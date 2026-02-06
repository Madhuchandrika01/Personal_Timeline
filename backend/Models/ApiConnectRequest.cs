namespace Backend.Models;

/// <summary>
/// Simple DTO for connecting an API provider (GitHub / Notion / Todoist).
/// The frontend will send { "accessToken": "..." }.
/// </summary>
public class ApiConnectRequest
{
    public string AccessToken { get; set; } = string.Empty;
}
