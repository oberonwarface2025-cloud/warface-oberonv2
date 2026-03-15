import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export const useOnlinePresence = () => {
  const [onlineCount, setOnlineCount] = useState(0);
  const { user } = useAuth();
  const lastPeakRef = useRef(0);
  const peakTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const channel = supabase.channel('online-users-detailed', {
      config: {
        presence: {
          key: user?.id || Math.random().toString(36).substring(7),
        },
      },
    });

    const savePeak = async (count: number) => {
      // Save peak if it's higher than last recorded peak (throttled to every 5 min)
      if (count > lastPeakRef.current) {
        lastPeakRef.current = count;
        
        if (peakTimeoutRef.current) {
          clearTimeout(peakTimeoutRef.current);
        }
        
        peakTimeoutRef.current = setTimeout(async () => {
          await supabase.from('online_peaks').insert({
            peak_count: count
          });
        }, 60000); // Salva após 1 minuto de estabilidade
      }
    };

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setOnlineCount(count);
        savePeak(count);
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
      if (peakTimeoutRef.current) {
        clearTimeout(peakTimeoutRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [user]);

  return onlineCount;
};
