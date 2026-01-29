import React from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { Check, X, HelpCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function RsvpCard() {
    const { profile } = useAuth();
    const queryClient = useQueryClient();

    const { data: rsvp, isLoading } = useQuery({
        queryKey: ['rsvp', profile?.user_id],
        queryFn: async () => {
            const { data } = await supabase.from('rsvps').select('*').eq('user_id', profile!.user_id).single();
            return data;
        },
        enabled: !!profile
    });

    const mutation = useMutation({
        mutationFn: async (status: 'CONFIRMED' | 'DECLINED') => {
            const { error } = await supabase.from('rsvps').upsert({
                user_id: profile!.user_id,
                status
            });
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['rsvp'] });
        }
    });

    if (isLoading) return <div className="h-40 bg-white rounded-2xl animate-pulse" />;

    const status = rsvp?.status || 'PENDING';

    return (
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 h-full relative overflow-hidden">
             {/* Decorative Background */}
             <div className="absolute right-0 top-0 w-32 h-32 bg-primary-50 rounded-bl-full -mr-8 -mt-8 opacity-50 pointer-events-none" />

            <h3 className="text-xl font-bold mb-1">Confirmar Asistencia</h3>
            <p className="text-slate-500 mb-6 text-sm">¿Vienes a la fiesta? Confirma para asignarte mesa.</p>

            <div className="grid grid-cols-2 gap-3">
                <button 
                    onClick={() => mutation.mutate('CONFIRMED')}
                    disabled={mutation.isPending}
                    className={cn(
                        "flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all",
                        status === 'CONFIRMED' 
                            ? "border-green-500 bg-green-50 text-green-700" 
                            : "border-slate-100 hover:border-green-200 text-slate-600"
                    )}
                >
                    <Check size={18} />
                    <span className="font-medium">Sí, voy</span>
                </button>

                <button 
                    onClick={() => mutation.mutate('DECLINED')}
                    disabled={mutation.isPending}
                    className={cn(
                        "flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all",
                        status === 'DECLINED' 
                            ? "border-red-500 bg-red-50 text-red-700" 
                            : "border-slate-100 hover:border-red-200 text-slate-600"
                    )}
                >
                    <X size={18} />
                    <span className="font-medium">No puedo</span>
                </button>
            </div>
            
            {status === 'PENDING' && (
                <div className="mt-4 flex items-center gap-2 text-amber-600 text-xs bg-amber-50 p-2 rounded-lg">
                    <HelpCircle size={14} />
                    <span>Esperamos tu respuesta para organizarnos.</span>
                </div>
            )}
            
            {mutation.isPending && (
                <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
                    <Loader2 className="animate-spin text-primary-600" />
                </div>
            )}
        </div>
    );
}