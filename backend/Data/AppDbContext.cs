using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<TimelineEntry> TimelineEntries => Set<TimelineEntry>();
    public DbSet<ApiConnection> ApiConnections => Set<ApiConnection>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>()
         .HasIndex(u => new { u.OAuthProvider, u.OAuthId }).IsUnique();

        b.Entity<TimelineEntry>()
         .HasOne(t => t.User)
         .WithMany(u => u.TimelineEntries)
         .HasForeignKey(t => t.UserId)
         .OnDelete(DeleteBehavior.Cascade);

        b.Entity<ApiConnection>()
         .HasOne(a => a.User)
         .WithMany(u => u.ApiConnections)
         .HasForeignKey(a => a.UserId)
         .OnDelete(DeleteBehavior.Cascade);
    }
}
