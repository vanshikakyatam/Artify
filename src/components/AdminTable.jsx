import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminTable({
  title = "Items",
  description = "Latest records from the items table.",
  emptyTitle = "Items",
  emptyDescription = "No items yet.",
  items,
  getItemTitle,
  getItemDescription,
  getItemBadge,
  renderMeta,
  onDelete,
  deletingId,
}) {
  if (!items.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-display">{emptyTitle}</CardTitle>
          <CardDescription>{emptyDescription}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-display font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {items.map((item) => (
          <Card key={item.id} className="overflow-hidden">
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-xl font-display">{getItemTitle(item)}</CardTitle>
                {getItemBadge ? <Badge variant="secondary">{getItemBadge(item)}</Badge> : null}
              </div>
              <CardDescription className="leading-relaxed">
                {getItemDescription(item)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2 pt-0">
              {renderMeta ? renderMeta(item) : null}
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onDelete(item)}
                disabled={deletingId === item.id}
              >
                {deletingId === item.id ? "Deleting..." : "Delete"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
