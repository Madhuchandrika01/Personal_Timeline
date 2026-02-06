using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class ThirdPartyApiService : IThirdPartyApiService
{
    private readonly AppDbContext _db;

    public ThirdPartyApiService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<TimelineEntry>> SyncUserDataAsync(int userId, string apiProvider)
    {
        var provider = apiProvider.ToLowerInvariant();

        return provider switch
        {
            "github"  => await SyncGitHubAsync(userId),
            "todoist" => await SyncTodoistAsync(userId),
            "notion"  => await SyncNotionAsync(userId),
            _         => Array.Empty<TimelineEntry>()
        };
    }

    public async Task<bool> ConnectApiAsync(int userId, string apiProvider, string accessToken)
    {
        var provider = apiProvider.ToLowerInvariant();

        var connection = await _db.ApiConnections
            .FirstOrDefaultAsync(c => c.UserId == userId && c.ApiProvider == provider);

        if (connection == null)
        {
            connection = new ApiConnection
            {
                UserId      = userId,
                ApiProvider = provider
            };
            _db.ApiConnections.Add(connection);
        }

        connection.AccessToken    = accessToken;
        connection.IsActive       = true;
        connection.TokenExpiresAt = DateTime.UtcNow.AddYears(1);
        connection.LastSyncAt     = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DisconnectApiAsync(int userId, string apiProvider)
    {
        var provider = apiProvider.ToLowerInvariant();

        var connection = await _db.ApiConnections
            .FirstOrDefaultAsync(c => c.UserId == userId && c.ApiProvider == provider);

        if (connection == null)
        {
            return false;
        }

        connection.IsActive    = false;
        connection.AccessToken = string.Empty;
        connection.LastSyncAt  = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return true;
    }

    // =========================================================
    // GitHub sync
    // =========================================================
    private async Task<IEnumerable<TimelineEntry>> SyncGitHubAsync(int userId)
    {
        var connection = await _db.ApiConnections
            .FirstOrDefaultAsync(c => c.UserId == userId && c.ApiProvider == "github" && c.IsActive);

        if (connection == null || string.IsNullOrWhiteSpace(connection.AccessToken))
            return Array.Empty<TimelineEntry>();

        var existingIds = await _db.TimelineEntries
            .Where(e => e.UserId == userId && e.SourceApi == "github")
            .Select(e => e.ExternalId ?? string.Empty)
            .ToListAsync();

        var existingSet = new HashSet<string>(existingIds);
        var newEntries  = new List<TimelineEntry>();

        try
        {
            using var client = new HttpClient();
            client.BaseAddress = new Uri("https://api.github.com/");
            client.DefaultRequestHeaders.UserAgent.ParseAdd("PersonalTimelineApp/1.0");
            client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("token", connection.AccessToken);

            var userResp = await client.GetAsync("user");
            if (!userResp.IsSuccessStatusCode) return Array.Empty<TimelineEntry>();

            using var userDoc = await JsonDocument.ParseAsync(await userResp.Content.ReadAsStreamAsync());
            var login = userDoc.RootElement.GetProperty("login").GetString();
            if (string.IsNullOrEmpty(login)) return Array.Empty<TimelineEntry>();

            var eventsResp = await client.GetAsync($"users/{login}/events");
            if (!eventsResp.IsSuccessStatusCode) return Array.Empty<TimelineEntry>();

            using var eventsDoc = await JsonDocument.ParseAsync(await eventsResp.Content.ReadAsStreamAsync());
            if (eventsDoc.RootElement.ValueKind != JsonValueKind.Array) return Array.Empty<TimelineEntry>();

            int count = 0;
            foreach (var ev in eventsDoc.RootElement.EnumerateArray())
            {
                if (count >= 10) break;

                var id = ev.GetProperty("id").GetString() ?? string.Empty;
                if (string.IsNullOrEmpty(id) || existingSet.Contains(id)) continue;

                var type = ev.GetProperty("type").GetString() ?? "GitHub Activity";
                
                DateTime eventTimeUtc = DateTime.UtcNow;
                if (ev.TryGetProperty("created_at", out var createdProp) && DateTime.TryParse(createdProp.GetString(), out var parsed))
                    eventTimeUtc = DateTime.SpecifyKind(parsed, DateTimeKind.Utc);

                string repoName = "";
                string? repoHtmlUrl = null;
                if (ev.TryGetProperty("repo", out var repoProp))
                {
                    repoName = repoProp.GetProperty("name").GetString() ?? "";
                    if (!string.IsNullOrEmpty(repoName)) repoHtmlUrl = $"https://github.com/{repoName}";
                }

                var title = !string.IsNullOrEmpty(repoName) ? $"{type} on {repoName}" : type;

                var entry = new TimelineEntry
                {
                    UserId      = userId,
                    Title       = title,
                    Description = $"Imported from GitHub event ({type}).",
                    EventDate   = eventTimeUtc,
                    EntryType   = "Project", 
                    Category    = "GitHub",
                    ImageUrl    = string.Empty,
                    ExternalUrl = repoHtmlUrl ?? string.Empty,
                    SourceApi   = "github",
                    ExternalId  = id,
                    Metadata    = ev.GetRawText(),
                    CreatedAt   = DateTime.UtcNow,
                    UpdatedAt   = DateTime.UtcNow
                };

                newEntries.Add(entry);
                existingSet.Add(id);
                count++;
            }

            if (newEntries.Count > 0)
            {
                _db.TimelineEntries.AddRange(newEntries);
            }

            
            connection.LastSyncAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return newEntries;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"GitHub sync failed: {ex.Message}");
            return Array.Empty<TimelineEntry>();
        }
    }

    // =========================================================
    // Todoist sync
    // =========================================================
    private async Task<IEnumerable<TimelineEntry>> SyncTodoistAsync(int userId)
    {
        var connection = await _db.ApiConnections
            .FirstOrDefaultAsync(c => c.UserId == userId && c.ApiProvider == "todoist" && c.IsActive);

        if (connection == null || string.IsNullOrWhiteSpace(connection.AccessToken))
            return Array.Empty<TimelineEntry>();

        var existingIds = await _db.TimelineEntries
            .Where(e => e.UserId == userId && e.SourceApi == "todoist")
            .Select(e => e.ExternalId ?? string.Empty)
            .ToListAsync();

        var existingSet = new HashSet<string>(existingIds);
        var newEntries  = new List<TimelineEntry>();

        try
        {
            using var client = new HttpClient();
            client.BaseAddress = new Uri("https://api.todoist.com/");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", connection.AccessToken);
            client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

            var response = await client.GetAsync("rest/v2/tasks");
            if (!response.IsSuccessStatusCode) return Array.Empty<TimelineEntry>();

            using var doc = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
            if (doc.RootElement.ValueKind != JsonValueKind.Array) return Array.Empty<TimelineEntry>();

            int count = 0;
            foreach (var task in doc.RootElement.EnumerateArray())
            {
                if (count >= 10) break;

                var id = task.GetProperty("id").GetString() ?? string.Empty;
                if (string.IsNullOrEmpty(id) || existingSet.Contains(id)) continue;

                var content = task.GetProperty("content").GetString() ?? "Todoist task";
                
                string description = "";
                if (task.TryGetProperty("description", out var descProp)) description = descProp.GetString() ?? "";

                DateTime eventDateUtc = DateTime.UtcNow;
                if (task.TryGetProperty("due", out var dueProp) && dueProp.ValueKind == JsonValueKind.Object)
                {
                    if (dueProp.TryGetProperty("datetime", out var dtProp) && DateTime.TryParse(dtProp.GetString(), out var parsedDt))
                        eventDateUtc = DateTime.SpecifyKind(parsedDt, DateTimeKind.Utc);
                    else if (dueProp.TryGetProperty("date", out var dateProp) && DateTime.TryParse(dateProp.GetString(), out var parsedDate))
                        eventDateUtc = DateTime.SpecifyKind(parsedDate, DateTimeKind.Utc);
                }

                var entry = new TimelineEntry
                {
                    UserId      = userId,
                    Title       = content,
                    Description = string.IsNullOrEmpty(description) ? "Imported from Todoist task." : description,
                    EventDate   = eventDateUtc,
                    EntryType   = "Task", 
                    Category    = "Todoist",
                    ImageUrl    = string.Empty,
                    ExternalUrl = string.Empty,
                    SourceApi   = "todoist",
                    ExternalId  = id,
                    Metadata    = task.GetRawText(),
                    CreatedAt   = DateTime.UtcNow,
                    UpdatedAt   = DateTime.UtcNow
                };

                newEntries.Add(entry);
                existingSet.Add(id);
                count++;
            }

            if (newEntries.Count > 0)
            {
                _db.TimelineEntries.AddRange(newEntries);
            }

            
            connection.LastSyncAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return newEntries;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Todoist sync failed: {ex.Message}");
            return Array.Empty<TimelineEntry>();
        }
    }

    // =========================================================
    // Notion sync
    // =========================================================
    private async Task<IEnumerable<TimelineEntry>> SyncNotionAsync(int userId)
    {
        var connection = await _db.ApiConnections
            .FirstOrDefaultAsync(c => c.UserId == userId && c.ApiProvider == "notion" && c.IsActive);

        if (connection == null || string.IsNullOrWhiteSpace(connection.AccessToken))
            return Array.Empty<TimelineEntry>();

        var existingIds = await _db.TimelineEntries
            .Where(e => e.UserId == userId && e.SourceApi == "notion")
            .Select(e => e.ExternalId ?? string.Empty)
            .ToListAsync();

        var existingSet = new HashSet<string>(existingIds);
        var newEntries  = new List<TimelineEntry>();

        try
        {
            using var client = new HttpClient();
            client.BaseAddress = new Uri("https://api.notion.com/");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", connection.AccessToken);
            client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
            client.DefaultRequestHeaders.Add("Notion-Version", "2022-06-28");

            var bodyObj = new { page_size = 20 };
            var bodyJson = JsonSerializer.Serialize(bodyObj);
            using var content = new StringContent(bodyJson, Encoding.UTF8, "application/json");

            var response = await client.PostAsync("v1/search", content);
            if (!response.IsSuccessStatusCode) return Array.Empty<TimelineEntry>();

            using var doc = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
            if (!doc.RootElement.TryGetProperty("results", out var results) || results.ValueKind != JsonValueKind.Array)
                return Array.Empty<TimelineEntry>();

            foreach (var item in results.EnumerateArray())
            {
                var objectType = item.GetProperty("object").GetString() ?? "";
                if (!string.Equals(objectType, "page", StringComparison.OrdinalIgnoreCase)) continue;

                var id = item.GetProperty("id").GetString() ?? string.Empty;
                if (string.IsNullOrEmpty(id) || existingSet.Contains(id)) continue;

                DateTime eventDateUtc = DateTime.UtcNow;
                if (item.TryGetProperty("last_edited_time", out var editedProp) && DateTime.TryParse(editedProp.GetString(), out var parsed))
                    eventDateUtc = DateTime.SpecifyKind(parsed, DateTimeKind.Utc);

                string externalUrl = "";
                if (item.TryGetProperty("url", out var urlProp)) externalUrl = urlProp.GetString() ?? "";

                string title = "Untitled Notion page";
                if (item.TryGetProperty("properties", out var props) && props.ValueKind == JsonValueKind.Object)
                {
                    foreach (var prop in props.EnumerateObject())
                    {
                        if (prop.Value.TryGetProperty("type", out var typeProp) && typeProp.GetString() == "title" &&
                            prop.Value.TryGetProperty("title", out var titleArray) && titleArray.GetArrayLength() > 0)
                        {
                            var first = titleArray[0];
                            if (first.TryGetProperty("plain_text", out var pt)) title = pt.GetString() ?? title;
                            break;
                        }
                    }
                }

                var entry = new TimelineEntry
                {
                    UserId      = userId,
                    Title       = title,
                    Description = "Imported from Notion page.",
                    EventDate   = eventDateUtc,
                    EntryType   = "Document", 
                    Category    = "Notion",
                    ImageUrl    = string.Empty,
                    ExternalUrl = externalUrl,
                    SourceApi   = "notion",
                    ExternalId  = id,
                    Metadata    = item.GetRawText(),
                    CreatedAt   = DateTime.UtcNow,
                    UpdatedAt   = DateTime.UtcNow
                };

                newEntries.Add(entry);
                existingSet.Add(id);
            }

            if (newEntries.Count > 0)
            {
                _db.TimelineEntries.AddRange(newEntries);
            }

            connection.LastSyncAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return newEntries;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Notion sync failed: {ex.Message}");
            return Array.Empty<TimelineEntry>();
        }
    }
}