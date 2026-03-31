import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { validateTextFields } from "@/services/moderation";

interface Profile {
  id: string;
  username: string;
  email?: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_image_url: string | null;
  role: "artist" | "collector" | "admin";
  location: string | null;
  website: string | null;
  instagram: string | null;
  twitter: string | null;
  is_verified: boolean;
  is_blocked: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    metadata?: { username?: string; display_name?: string; role?: string },
  ) => Promise<{ requiresEmailVerification: boolean; hasSession: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeRole(role?: string): "artist" | "collector" | "admin" {
  if (role === "artist" || role === "admin") {
    return role;
  }

  return "collector";
}

function getAuthErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return "Unable to complete authentication. Please try again.";
  }

  const normalizedMessage = error.message.trim();

  if (/error sending confirmation email/i.test(normalizedMessage)) {
    return "Supabase could not send the confirmation email. Please check your Auth email or SMTP settings and try again.";
  }

  if (/user already registered/i.test(normalizedMessage)) {
    return "An account with this email already exists. Try signing in instead.";
  }

  if (/invalid login credentials/i.test(normalizedMessage)) {
    return "Invalid email or password.";
  }

  return normalizedMessage || "Unable to complete authentication. Please try again.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const ensureProfile = useCallback(async (authUser: User) => {
    const username =
      (authUser.user_metadata?.username as string | undefined)?.trim().toLowerCase() ||
      `user_${authUser.id.slice(0, 8)}`;
    const displayName =
      (authUser.user_metadata?.display_name as string | undefined)?.trim() ||
      username;

    const { error } = await supabase.from("profiles").upsert(
      {
        id: authUser.id,
        username,
        display_name: displayName,
        role: normalizeRole(authUser.user_metadata?.role as string | undefined),
      },
      {
        onConflict: "id",
        ignoreDuplicates: false,
      },
    );

    if (error) {
      throw error;
    }
  }, []);

  const fetchProfile = useCallback(async (authUser: User) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .single();

      if (error?.code === "PGRST116") {
        await ensureProfile(authUser);
        const { data: createdProfile, error: createdProfileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .single();

        if (createdProfileError) throw createdProfileError;
        setProfile(createdProfile as Profile);
        return;
      }

      if (error) throw error;

      const resolvedProfile = data as Profile;

      if (resolvedProfile.is_blocked) {
        setProfile(resolvedProfile);
        await supabase.auth.signOut();
        toast.error("Your account has been blocked. Please contact support.");
        navigate("/home");
        return;
      }

      setProfile(resolvedProfile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      setProfile(null);
    }
  }, [ensureProfile, navigate]);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        setTimeout(() => {
          void fetchProfile(currentSession.user);
        }, 0);
      } else {
        setProfile(null);
      }

      if (event === "SIGNED_OUT") {
        navigate("/");
      }
    });

    void supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        void fetchProfile(initialSession.user);
      }

      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile, navigate]);

  const signUp = async (
    email: string,
    password: string,
    metadata?: { username?: string; display_name?: string; role?: string },
  ) => {
    try {
      await validateTextFields([
        { label: "Username", value: metadata?.username },
        { label: "Display Name", value: metadata?.display_name },
      ]);

      const normalizedMetadata = {
        ...metadata,
        role: normalizeRole(metadata?.role),
      };

      const emailRedirectTo = `${window.location.origin}/login`;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo,
          data: normalizedMetadata,
        },
      });

      if (error) throw error;

      let resolvedSession = data.session ?? null;

      if (!resolvedSession) {
        const { data: sessionCheck, error: sessionCheckError } = await supabase.auth.getSession();

        if (sessionCheckError) {
          console.error("Post-signUp session check failed:", {
            email,
            message: sessionCheckError.message,
            status: sessionCheckError.status,
          });
        }

        resolvedSession = sessionCheck.session ?? null;
      }

      const hasSession = Boolean(resolvedSession);
      const requiresEmailVerification = !hasSession;

      if (requiresEmailVerification) {
        toast.success("Check your email to verify your account!");
      } else {
        await ensureProfile(resolvedSession.user);
        toast.success("Account created successfully.");
        navigate("/explore");
      }

      return { requiresEmailVerification, hasSession };
    } catch (error) {
      console.error("Supabase sign up failed:", {
        email,
        message: error instanceof Error ? error.message : "Unknown error",
        name: error instanceof Error ? error.name : undefined,
        status:
          typeof error === "object" && error !== null && "status" in error
            ? (error as { status?: unknown }).status
            : undefined,
        code:
          typeof error === "object" && error !== null && "code" in error
            ? (error as { code?: unknown }).code
            : undefined,
      });

      throw new Error(getAuthErrorMessage(error));
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      toast.success("Welcome back!");
      navigate("/home");
    } catch (error) {
      console.error("Supabase sign in failed:", {
        email,
        message: error instanceof Error ? error.message : "Unknown error",
        name: error instanceof Error ? error.name : undefined,
        status:
          typeof error === "object" && error !== null && "status" in error
            ? (error as { status?: unknown }).status
            : undefined,
        code:
          typeof error === "object" && error !== null && "code" in error
            ? (error as { code?: unknown }).code
            : undefined,
      });

      throw new Error(getAuthErrorMessage(error));
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    toast.success("Signed out successfully");
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) throw new Error("Not authenticated");

    await validateTextFields([
      { label: "Display Name", value: updates.display_name },
      { label: "Bio", value: updates.bio },
      { label: "Location", value: updates.location },
    ]);

    const { role, is_verified, id, created_at, ...safeUpdates } = updates as Partial<Profile> & {
      role?: never;
      is_verified?: never;
      id?: never;
      created_at?: never;
    };

    const { error } = await supabase
      .from("profiles")
      .update(safeUpdates)
      .eq("id", user.id);

    if (error) throw error;

    setProfile((prev) => (prev ? { ...prev, ...safeUpdates } : prev));
    toast.success("Profile updated!");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
