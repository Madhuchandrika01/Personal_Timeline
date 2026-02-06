using Backend.Models;

namespace Backend.Services;

public interface IThirdPartyApiService
{
    /// <summary>
    /// Sync data from a third-party provider (github / notion / todoist)
    /// and return any new TimelineEntry objects that were created.
    /// </summary>
    Task<IEnumerable<TimelineEntry>> SyncUserDataAsync(int userId, string apiProvider);

    /// <summary>
    /// Save or update the connection for a provider, including its access token.
    /// </summary>
    Task<bool> ConnectApiAsync(int userId, string apiProvider, string accessToken);

    /// <summary>
    /// Disable a provider for this user.
    /// </summary>
    Task<bool> DisconnectApiAsync(int userId, string apiProvider);
}
