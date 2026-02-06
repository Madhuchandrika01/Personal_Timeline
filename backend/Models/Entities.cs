namespace Backend.Models;

public class User
{
    public int Id { get; set; }
    public string OAuthProvider { get; set; } = "";
    public string OAuthId { get; set; } = "";
    public string Email { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public string ProfileImageUrl { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastLoginAt { get; set; }

    // Navigation collections
    public ICollection<TimelineEntry> TimelineEntries { get; set; } = new List<TimelineEntry>();
    public ICollection<ApiConnection> ApiConnections { get; set; } = new List<ApiConnection>();
}

public class TimelineEntry
{
    public int Id { get; set; }

    // Foreign key
    public int UserId { get; set; }
    public User? User { get; set; }

    // Core fields (match README + your migration)
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public DateTime EventDate { get; set; }

    // Achievement, Activity, Milestone, Memory, etc.
    public string EntryType { get; set; } = "";
    public string Category { get; set; } = "";

    // Optional media/links
    public string? ImageUrl { get; set; }
    public string? ExternalUrl { get; set; }

    // Third-party integration info
    public string? SourceApi { get; set; }   // "github", "notion", "todoist"
    public string? ExternalId { get; set; }  // ID from external API
    public string? Metadata { get; set; }    // JSON for extra data

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class ApiConnection
{
    public int Id { get; set; }

    // Foreign key
    public int UserId { get; set; }
    public User? User { get; set; }

    // Which API: "github", "notion", "todoist"
    public string ApiProvider { get; set; } = "";
    public string AccessToken { get; set; } = "";
    public string? RefreshToken { get; set; }
    public DateTime? TokenExpiresAt { get; set; }
    public DateTime? LastSyncAt { get; set; }
    public bool IsActive { get; set; } = true;
    public string? Settings { get; set; } // JSON for provider-specific settings
}
