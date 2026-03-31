import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const emptyForm = {
  title: "",
  description: "",
};

export default function AdminForm({ initialValues, isEditing, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setForm(
      initialValues
        ? {
            title: initialValues.title || "",
            description: initialValues.description || "",
          }
        : emptyForm,
    );
  }, [initialValues]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-display">
          {isEditing ? "Edit item" : "Add item"}
        </CardTitle>
        <CardDescription>Manage the items collection from one place.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="admin-title" className="text-sm font-medium text-foreground">
              Title
            </label>
            <Input
              id="admin-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Item title"
              required
            />
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="admin-description"
              className="text-sm font-medium text-foreground"
            >
              Description
            </label>
            <Textarea
              id="admin-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              className="min-h-28"
              placeholder="Short description"
              required
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" disabled={submitting} className="min-w-32">
              {submitting ? "Saving..." : isEditing ? "Update item" : "Add item"}
            </Button>

            {isEditing ? (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
