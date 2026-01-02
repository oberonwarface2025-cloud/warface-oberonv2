import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export const useOnlinePresence = () => {
  const [onlineCount, setOnlineCount] = useState(0);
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
        const count = Object.keys(state).length;
        setOnlineCount(count);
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

  return onlineCount;
};
