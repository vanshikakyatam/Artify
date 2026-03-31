import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function getInitials(name, email) {
  const source = (name || email || "?").trim();

  if (!source) return "?";

  return source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || source[0].toUpperCase();
}

export default function UserTable({ users, onToggleBlock, togglingId }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-display">Users</CardTitle>
        <CardDescription>Artist and collector profiles from Supabase.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="overflow-x-auto">
            <table className="container min-w-full border-collapse text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Profile</th>
                  <th className="px-4 py-3 font-medium">Username</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const displayName = user.username || "Unknown user";
                  const email = user.email || "-";
                  const blocked = Boolean(user.is_blocked);
                  const initials = getInitials(displayName, email);

                  return (
                    <tr key={user.id} className="border-t border-border transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <Avatar className="h-10 w-10">
                          {user.avatar_url ? <AvatarImage src={user.avatar_url} alt={displayName} /> : null}
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{displayName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{email}</td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary" className="capitalize">
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={blocked ? "destructive" : "default"}>
                          {blocked ? "Blocked" : "Active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          type="button"
                          variant={blocked ? "outline" : "destructive"}
                          size="sm"
                          onClick={() => onToggleBlock(user)}
                          disabled={togglingId === user.id}
                        >
                          {togglingId === user.id
                            ? "Updating..."
                            : blocked
                              ? "Unblock"
                              : "Block"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
