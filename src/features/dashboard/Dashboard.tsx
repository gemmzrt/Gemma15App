import React, { useEffect } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { motion } from 'framer-motion';
import { Calendar, Music, Image as ImageIcon, MessageSquare, User, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProfileForm from '@/features/profile/ProfileForm';
import { Button } from '@/components/ui/Button';
import RsvpCard from '@/features/rsvp/RsvpCard';

function useTableAssignment(userId: string | undefined) {
    return useQuery({
        queryKey: ['table', userId],
        queryFn: async () => {
            if (!userId) return null;
            const { data } = await supabase.from('table_assignments').select('table_label').eq('user_id', userId).single();
            return data?.table_label || null;
        },
        enabled: !!userId
    });
}

export default function Dashboard() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const { data: tableLabel } = useTableAssignment(profile?.user_id);

  // Realtime subscription for Table Assignment
  useEffect(() => {
    if (!profile?.user_id) return;

    const channel = supabase
        .channel('table-updates')
        .on('postgres_changes', { 
            event: 'UPDATE', 
            schema: 'public', 
            table: 'table_assignments', 
            filter: `user_id=eq.${profile.user_id}` 
        }, () => {
            queryClient.invalidateQueries({ queryKey: ['table'] });
        })
        .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profile, queryClient]);

  // Handle loading or missing profile state gracefully
  if (!profile) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
             <div className="text-slate-400">Cargando perfil...</div>
        </div>
    );
  }

  // Force profile completion
  if (!profile.first_name || !profile.last_name) {
    return (
        <div className="min-h-screen bg-slate-50 p-4 pt-10">
            <ProfileForm />
        </div>
    );
  }

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
            <h1 className="font-bold text-xl text-primary-600">Gemma 15</h1>
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-600 hidden sm:block">Hola, {profile.first_name}</span>
                <Link to="/profile" className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center overflow-hidden border border-primary-200">
                    {profile.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-primary-600" />}
                </Link>
            </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4">
        <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-3 gap-4 auto-rows-min"
        >
            {/* 1. RSVP (Priority) */}
            <motion.div variants={item} className="md:col-span-2">
                <RsvpCard />
            </motion.div>

            {/* 2. Table Assignment */}
            <motion.div variants={item} className="bg-gradient-to-br from-violet-500 to-fuchsia-600 rounded-2xl p-6 text-white shadow-lg flex flex-col justify-center items-center text-center min-h-[160px]">
                <MapPin className="w-8 h-8 mb-2 opacity-80" />
                <h3 className="text-lg font-medium opacity-90">Tu Mesa</h3>
                {tableLabel ? (
                    <span className="text-4xl font-bold mt-1 tracking-wider">{tableLabel}</span>
                ) : (
                    <span className="text-sm mt-2 opacity-75 bg-white/20 px-3 py-1 rounded-full">Próximamente</span>
                )}
            </motion.div>

            {/* 3. Photos */}
            <motion.div variants={item} className="bg-white rounded-2xl shadow-sm p-6 md:col-span-1 border border-slate-100 hover:shadow-md transition-shadow">
                <Link to="/photos" className="flex flex-col h-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="bg-pink-100 p-2 rounded-lg text-pink-600"><ImageIcon size={24} /></div>
                        <h3 className="font-semibold text-lg">Fotos</h3>
                    </div>
                    <p className="text-sm text-slate-500 flex-1">Subí tus fotos con Gemma y mirá la galería.</p>
                    <Button variant="secondary" className="mt-4 w-full">Ver Galería</Button>
                </Link>
            </motion.div>

            {/* 4. Music */}
            <motion.div variants={item} className="bg-white rounded-2xl shadow-sm p-6 md:col-span-1 border border-slate-100 hover:shadow-md transition-shadow">
                <Link to="/songs" className="flex flex-col h-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="bg-green-100 p-2 rounded-lg text-green-600"><Music size={24} /></div>
                        <h3 className="font-semibold text-lg">DJ Guest</h3>
                    </div>
                    <p className="text-sm text-slate-500 flex-1">Sugerí temas para que suenen en la fiesta.</p>
                    <Button variant="secondary" className="mt-4 w-full">Sugerir Canción</Button>
                </Link>
            </motion.div>

            {/* 5. Chat */}
            <motion.div variants={item} className="bg-white rounded-2xl shadow-sm p-6 md:col-span-1 border border-slate-100 hover:shadow-md transition-shadow">
                <Link to="/chat" className="flex flex-col h-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><MessageSquare size={24} /></div>
                        <h3 className="font-semibold text-lg">Chat</h3>
                    </div>
                    <p className="text-sm text-slate-500 flex-1">Mensajea con otros invitados en vivo.</p>
                    <Button variant="secondary" className="mt-4 w-full">Abrir Chat</Button>
                </Link>
            </motion.div>

        </motion.div>

        {profile.role === 'ADMIN' && (
            <div className="mt-8 flex justify-center">
                <Link to="/admin">
                    <Button variant="outline">Ir al Panel de Admin</Button>
                </Link>
            </div>
        )}
      </main>
    </div>
  );
}