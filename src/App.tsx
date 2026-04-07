/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import Dashboard from './components/Dashboard';
import Auth from './components/Auth';
import { auth } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { supabase } from './lib/supabase';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      if (!authUser) {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Initial fetch from Supabase
    const fetchProfile = async (retries = 3) => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.uid)
          .single();

        if (error) {
          if (retries > 0) {
            // Wait 1 second and retry
            setTimeout(() => fetchProfile(retries - 1), 1000);
            return;
          }
          console.error('Error fetching Supabase profile:', error);
          setProfile(null);
        } else {
          // Map Supabase fields to the format expected by the app
          setProfile({
            uid: data.id,
            displayName: data.display_name,
            role: data.role,
            email: data.email,
            serialNumber: data.serial_number,
            subject: data.subject,
            assignedClasses: data.assigned_classes,
            classId: data.class_id
          });
        }
      } catch (err) {
        console.error('Supabase profile fetch error:', err);
      } finally {
        if (retries === 0) setLoading(false);
      }
    };

    setLoading(true);
    fetchProfile();

    // Real-time subscription for profile changes
    const channel = supabase
      .channel(`user-profile-${user.uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users',
          filter: `id=eq.${user.uid}`
        },
        (payload) => {
          const data = payload.new as any;
          if (data) {
            setProfile({
              uid: data.id,
              displayName: data.display_name,
              role: data.role,
              email: data.email,
              serialNumber: data.serial_number,
              subject: data.subject,
              assignedClasses: data.assigned_classes,
              classId: data.class_id
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6">
        <div className="text-center space-y-6">
          <div className="w-20 h-20 border-4 border-amber-500/30 border-t-amber-500 rounded-3xl animate-spin mx-auto shadow-2xl shadow-amber-500/20"></div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-white">جاري تحميل النظام...</h2>
            <p className="text-slate-500 font-mono text-xs uppercase tracking-widest">Hudaibiyah School System • SECURE BOOT</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617]">
      {user && profile ? <Dashboard user={profile} /> : <Auth />}
    </div>
  );
}

