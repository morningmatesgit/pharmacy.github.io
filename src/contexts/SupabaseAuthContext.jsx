import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import { usePageVisibility } from '@/hooks/usePageVisibility';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const isVisible = usePageVisibility();

  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = useCallback(async (authUser) => {
    if (!authUser) return null;
    const { data: profile, error } = await supabase
      .from('profiles')
      .select(`
        *,
        pharmacies ( name )
      `)
      .eq('id', authUser.id)
      .single();
    
    if (error) {
      console.error("Error fetching profile:", error);
      await supabase.auth.signOut();
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "Could not retrieve user profile. Please log in again.",
      });
      return null;
    }
    
    const enrichedProfile = {
      ...profile,
      pharmacyName: profile.pharmacies?.name || 'AllReal Pharma'
    };

    return { ...authUser, profile: enrichedProfile };
  }, [toast]);

  const handleSession = useCallback(async (currentSession) => {
    setLoading(true);
    if (currentSession?.user) {
      const fullUser = await fetchUserProfile(currentSession.user);
      setUser(fullUser);
      setSession(currentSession);
    } else {
      setUser(null);
      setSession(null);
    }
    setLoading(false);
  }, [fetchUserProfile]);

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      await handleSession(session);
    };

    if (isVisible) {
      getSession();
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setSession(session);
          navigate('/update-password');
        } else if (event === 'SIGNED_IN') {
          await handleSession(session);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setSession(null);
          navigate('/login');
        } else if (event === 'TOKEN_REFRESHED') {
          setSession(session);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [handleSession, navigate, isVisible]);

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      toast({
        variant: "destructive",
        title: "Sign in Failed",
        description: error.message || "Something went wrong",
      });
    }
    return { error };
  }, [toast]);

  const signUp = useCallback(async (email, password, metadata) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });

    if (error) {
      toast({
        variant: "destructive",
        title: "Sign up Failed",
        description: error.message || "Something went wrong",
      });
    }
    return { data, error };
  }, [toast]);

  const signInWithOtp = useCallback(async (email, token = null) => {
    if (!token) {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
        },
      });
      if (error) {
        toast({ variant: "destructive", title: "OTP Error", description: error.message });
      }
      return { error };
    } else {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'email',
      });
      if (error) {
        toast({ variant: "destructive", title: "OTP Verification Failed", description: error.message });
      }
      return { error };
    }
  }, [toast]);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({ variant: "destructive", title: "Sign out Failed", description: error.message });
    } else {
      setUser(null);
      setSession(null);
      navigate('/login');
    }
    return { error };
  }, [toast, navigate]);

  const requestPasswordReset = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/update-password`,
    });
    if (error) {
      toast({ 
        variant: "destructive", 
        title: "Password Reset Error", 
        description: "Could not send reset email. This might be due to email provider settings in your Supabase project." 
      });
    }
    return { error };
  }, [toast]);

  const updatePassword = useCallback(async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast({ variant: "destructive", title: "Password Update Failed", description: error.message });
    }
    return { error };
  }, [toast]);

  const value = useMemo(() => ({
    user,
    session,
    loading,
    signIn,
    signUp,
    signInWithOtp,
    signOut,
    requestPasswordReset,
    updatePassword,
  }), [user, session, loading, signIn, signUp, signInWithOtp, signOut, requestPasswordReset, updatePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
