using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Backend.Data;
using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models; 


var webRootPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
var uploadsPath = Path.Combine(webRootPath, "uploads");

if (!Directory.Exists(uploadsPath))
{
    Directory.CreateDirectory(uploadsPath);
}

var builder = WebApplication.CreateBuilder(args);


builder.Services.AddDbContext<AppDbContext>(opt =>
{
    opt.UseSqlite(builder.Configuration.GetConnectionString("Default"));
});

builder.Services.AddScoped<IThirdPartyApiService, ThirdPartyApiService>();
builder.Services.AddEndpointsApiExplorer();


builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Backend API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: \"Authorization: Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddCors(opt =>
{
    opt.AddPolicy("frontend", p =>
    {
        p.WithOrigins("http://localhost:5173")
          .AllowAnyHeader()
          .AllowAnyMethod()
          .AllowCredentials();
    });
});

var jwtSection  = builder.Configuration.GetSection("Jwt");
var jwtIssuer   = jwtSection["Issuer"] ?? "timeline.local";
var jwtAudience = jwtSection["Audience"] ?? "timeline.web";
var jwtKey      = jwtSection["Key"] ?? "CHANGE_ME_TO_A_LONG_RANDOM_SECRET_STRING";

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme    = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultSignInScheme       = "External";
    })
    .AddCookie("External", options =>
    {
        options.Cookie.Name = "personal_timeline_external";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = Microsoft.AspNetCore.Http.SameSiteMode.Lax;
        options.Cookie.SecurePolicy = Microsoft.AspNetCore.Http.CookieSecurePolicy.None;
    })
    .AddJwtBearer(options =>
    {
        options.RequireHttpsMetadata = false;
        options.SaveToken = true;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey         = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer   = false,
            ValidIssuer      = jwtIssuer,
            ValidateAudience = false,
            ValidAudience    = jwtAudience,
            ValidateLifetime = true,
            ClockSkew        = TimeSpan.FromMinutes(2),
        };
        options.Events = new JwtBearerEvents { OnChallenge = ctx => Task.CompletedTask };
    })
    .AddGoogle(GoogleDefaults.AuthenticationScheme, options =>
    {
        options.ClientId     = builder.Configuration["GoogleOAuth:ClientId"]!;
        options.ClientSecret = builder.Configuration["GoogleOAuth:ClientSecret"]!;
        options.CallbackPath = "/signin-google";
        options.SignInScheme = "External";
        options.Events.OnRemoteFailure = context =>
        {
            context.Response.Redirect("http://localhost:5173/login?error=oauth");
            context.HandleResponse();
            return Task.CompletedTask;
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
}

app.UseCors("frontend");
app.UseSwagger();
app.UseSwaggerUI();

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(webRootPath),
    RequestPath = ""
});

app.UseAuthentication();
app.UseAuthorization();


void DeleteFileIfExists(string? imageUrl)
{
    if (string.IsNullOrEmpty(imageUrl)) return;

    try
    {
        if (!imageUrl.Contains("/uploads/")) return;

        string fileName;
        if (Uri.TryCreate(imageUrl, UriKind.Absolute, out Uri? uri))
        {
            var path = uri.AbsolutePath; 
            int index = path.IndexOf("/uploads/", StringComparison.OrdinalIgnoreCase);
            if (index != -1)
                fileName = path.Substring(index + "/uploads/".Length);
            else
                fileName = Path.GetFileName(path);
        }
        else
        {
            int index = imageUrl.IndexOf("/uploads/", StringComparison.OrdinalIgnoreCase);
            if (index != -1)
                fileName = imageUrl.Substring(index + "/uploads/".Length);
            else
                return;
        }

        var filePath = Path.Combine(uploadsPath, fileName);
        Console.WriteLine($"[DELETE] Attempting to delete: {filePath}");

        if (File.Exists(filePath))
        {
            File.Delete(filePath);
            Console.WriteLine("[DELETE] SUCCESS: File deleted.");
        }
        else
        {
            Console.WriteLine("[DELETE] SKIP: File not found on disk.");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[DELETE] ERROR: Could not delete file. {ex.Message}");
    }
}

// ===== ENDPOINTS =====

app.MapGet("/health", () => Results.Ok(new { ok = true }));

app.MapPost("/api/upload", async (IFormFile file) =>
{
    if (file == null || file.Length == 0) return Results.BadRequest("No file.");
    
    if (!Directory.Exists(uploadsPath)) Directory.CreateDirectory(uploadsPath);

    var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
    var filePath = Path.Combine(uploadsPath, fileName);

    using (var stream = new FileStream(filePath, FileMode.Create))
    {
        await file.CopyToAsync(stream);
    }

    return Results.Ok(new { url = $"/uploads/{fileName}" });
})
.DisableAntiforgery();

app.MapGet("/auth/google/login", () =>
    Results.Challenge(new AuthenticationProperties { RedirectUri = "/auth/google/callback" }, new[] { GoogleDefaults.AuthenticationScheme }));

app.MapGet("/auth/google/callback", async (HttpContext ctx, AppDbContext db) =>
{
    var result = await ctx.AuthenticateAsync("External");
    if (!result.Succeeded) return Results.Unauthorized();

    var email = result.Principal.FindFirstValue(ClaimTypes.Email) ?? "";
    var name = result.Principal.FindFirstValue(ClaimTypes.Name) ?? "";
    var googleId = result.Principal.FindFirstValue(ClaimTypes.NameIdentifier);

    if (string.IsNullOrEmpty(googleId)) return Results.Unauthorized();

    var user = await db.Users.FirstOrDefaultAsync(u => u.OAuthProvider == "Google" && u.OAuthId == googleId);
    if (user == null)
    {
        user = new User { OAuthProvider = "Google", OAuthId = googleId, Email = email, DisplayName = name, CreatedAt = DateTime.UtcNow, LastLoginAt = DateTime.UtcNow };
        db.Users.Add(user);
    }
    else
    {
        user.Email = email;
        user.DisplayName = name;
        user.LastLoginAt = DateTime.UtcNow;
    }
    await db.SaveChangesAsync();

    var token = CreateJwt(user, jwtIssuer, jwtAudience, jwtKey);
    await ctx.SignOutAsync("External");
    return Results.Redirect($"http://localhost:5173/auth/callback#token={token}");
});

app.MapGet("/api/timeline", async (AppDbContext db, ClaimsPrincipal user) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();
    return Results.Ok(await db.TimelineEntries.Where(e => e.UserId == uid).OrderByDescending(e => e.EventDate).ToListAsync());
}).RequireAuthorization();

app.MapPost("/api/timeline", async (AppDbContext db, ClaimsPrincipal user, TimelineEntry input) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();
    input.Id = 0;
    input.UserId = uid.Value;
    input.CreatedAt = DateTime.UtcNow;
    input.UpdatedAt = DateTime.UtcNow;
    db.TimelineEntries.Add(input);
    await db.SaveChangesAsync();
    return Results.Ok(input);
}).RequireAuthorization();

app.MapPut("/api/timeline/{id:int}", async (int id, AppDbContext db, ClaimsPrincipal user, TimelineEntry updated) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();

    var entry = await db.TimelineEntries.FirstOrDefaultAsync(e => e.Id == id && e.UserId == uid);
    if (entry == null) return Results.NotFound();

    if (entry.ImageUrl != updated.ImageUrl)
    {
        DeleteFileIfExists(entry.ImageUrl);
    }

    entry.Title = updated.Title;
    entry.Description = updated.Description;
    entry.EventDate = updated.EventDate;
    entry.Category = updated.Category;
    entry.EntryType = updated.EntryType; 
    entry.ImageUrl = updated.ImageUrl;
    entry.ExternalUrl = updated.ExternalUrl;
    entry.Metadata = updated.Metadata;
    entry.UpdatedAt = DateTime.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(entry);
}).RequireAuthorization();

app.MapDelete("/api/timeline/{id:int}", async (int id, AppDbContext db, ClaimsPrincipal user) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();

    var entry = await db.TimelineEntries.FirstOrDefaultAsync(e => e.Id == id && e.UserId == uid);
    if (entry == null) return Results.NotFound();

    DeleteFileIfExists(entry.ImageUrl);

    db.TimelineEntries.Remove(entry);
    await db.SaveChangesAsync();
    return Results.Ok();
}).RequireAuthorization();

app.MapGet("/api/connections", async (AppDbContext db, ClaimsPrincipal user) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();
    return Results.Ok(await db.ApiConnections.Where(c => c.UserId == uid).ToListAsync());
}).RequireAuthorization();

app.MapPost("/api/connections/{provider}", async (string provider, ApiConnectRequest req, ClaimsPrincipal user, IThirdPartyApiService svc, AppDbContext db) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();
    await svc.ConnectApiAsync(uid.Value, provider, req.AccessToken);
    var conn = await db.ApiConnections.FirstOrDefaultAsync(c => c.UserId == uid && c.ApiProvider == provider.ToLowerInvariant());
    return Results.Ok(conn);
}).RequireAuthorization();

app.MapDelete("/api/connections/{provider}", async (string provider, ClaimsPrincipal user, IThirdPartyApiService svc, AppDbContext db) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();
    await svc.DisconnectApiAsync(uid.Value, provider);
    return Results.Ok(await db.ApiConnections.Where(c => c.UserId == uid).ToListAsync());
}).RequireAuthorization();

app.MapPost("/api/integrations/{provider}/sync", async (string provider, ClaimsPrincipal user, IThirdPartyApiService svc) =>
{
    var uid = GetUserId(user);
    if (uid == null) return Results.Unauthorized();
    return Results.Ok(await svc.SyncUserDataAsync(uid.Value, provider));
}).RequireAuthorization();

app.MapGet("/api/user/me", async (AppDbContext db, ClaimsPrincipal user) =>
{
    var userId = GetUserId(user);
    if (userId == null) return Results.Unauthorized();

    var dbUser = await db.Users.FindAsync(userId);
    if (dbUser == null) return Results.NotFound();

    return Results.Ok(new { 
        dbUser.DisplayName, 
        dbUser.Email, 
        dbUser.ProfileImageUrl 
    });
}).RequireAuthorization();

app.MapPut("/api/user/me", async (AppDbContext db, ClaimsPrincipal user, User updated) =>
{
    var userId = GetUserId(user);
    if (userId == null) return Results.Unauthorized();

    var dbUser = await db.Users.FindAsync(userId);
    if (dbUser == null) return Results.NotFound();

    if (!string.IsNullOrEmpty(updated.DisplayName)) 
        dbUser.DisplayName = updated.DisplayName;
    
    if (updated.ProfileImageUrl != null && updated.ProfileImageUrl != dbUser.ProfileImageUrl)
    {
        DeleteFileIfExists(dbUser.ProfileImageUrl);
        dbUser.ProfileImageUrl = updated.ProfileImageUrl;
    }

    await db.SaveChangesAsync();
    return Results.Ok(dbUser);
}).RequireAuthorization();

app.Run();

int? GetUserId(ClaimsPrincipal principal)
{
    var sub = principal.FindFirstValue("sub") ?? principal.FindFirstValue(ClaimTypes.NameIdentifier);
    return int.TryParse(sub, out var id) ? id : null;
}

string CreateJwt(User user, string iss, string aud, string key)
{
    var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha256);
    var claims = new[] { new Claim("sub", user.Id.ToString()), new Claim(ClaimTypes.Name, user.DisplayName ?? ""), new Claim(ClaimTypes.Email, user.Email ?? "") };
    var token = new JwtSecurityToken(iss, aud, claims, DateTime.UtcNow, DateTime.UtcNow.AddHours(8), creds);
    return new JwtSecurityTokenHandler().WriteToken(token);
}