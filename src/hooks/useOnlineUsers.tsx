import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface OnlineUser {
  odwBk: string;
  odwBkNick: string | null;
  odwBkEmail: string;
  odwBkAt: string;
}

export const useOnlineUsers = () => {
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const channel = supabase.channel('online-users-detailed', {
      config: {
        presence: {
          key: user?.id || Math.random().toString(36).substring(7),
        },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const users: OnlineUser[] = [];
        
        Object.entries(state).forEach(([key, presences]) => {
          if (Array.isArray(presences) && presences.length > 0) {
            const presence = presences[0] as any;
            users.push({
              odwBk: presence.odwBk || key,
              odwBkNick: presence.odwBkNick || null,
              odwBkEmail: presence.odwBkEmail || 'Anônimo',
              odwBkAt: presence.odwBkAt || new Date().toISOString(),
            });
          }
        });
        
        setOnlineUsers(users);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Buscar dados do perfil do usuário logado
          let nick: string | null = null;
          let email = 'Anônimo';
          
          if (user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('nick, email')
              .eq('id', user.id)
              .single();
            
            if (profile) {
              nick = profile.nick;
              email = profile.email;
            }
          }
          
          await channel.track({
            odwBk: user?.id || 'anonymous',
            odwBkNick: nick,
            odwBkEmail: email,
            odwBkAt: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return onlineUsers;
};
