using Microsoft.AspNetCore.SignalR;

namespace NexoOps.Api.Hubs;

public sealed class OperationsHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        await Clients.Caller.SendAsync("connectionReady", new { connectedAt = DateTime.UtcNow });
        await base.OnConnectedAsync();
    }
}
