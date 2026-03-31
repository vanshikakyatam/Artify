import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { RequireAdmin } from "@/components/routes/RequireAdmin";
import { RequireArtist } from "@/components/routes/RequireArtist";
import { RequireAuth } from "@/components/routes/RequireAuth";

const mockUseAuth = vi.fn();

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

function renderProtectedRoute(element: ReactNode) {
  render(
    <MemoryRouter initialEntries={["/protected"]}>
      <Routes>
        <Route element={element}>
          <Route path="/protected" element={<div>Protected Content</div>} />
        </Route>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/home" element={<div>Home Page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("route guards", () => {
  it("RequireAuth redirects anonymous users to login", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      profile: null,
      loading: false,
    });

    renderProtectedRoute(<RequireAuth />);

    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  it("RequireArtist allows active artists", () => {
    mockUseAuth.mockReturnValue({
      user: { email: "artist@example.com" },
      profile: { role: "artist", is_blocked: false },
      loading: false,
    });

    renderProtectedRoute(<RequireArtist />);

    expect(screen.getByText("Protected Content")).toBeInTheDocument();
  });

  it("RequireAdmin redirects blocked admins away", () => {
    mockUseAuth.mockReturnValue({
      user: { email: "artify.admin@gmail.com" },
      profile: { role: "admin", is_blocked: true },
      loading: false,
    });

    renderProtectedRoute(<RequireAdmin />);

    expect(screen.getByText("Home Page")).toBeInTheDocument();
  });
});
