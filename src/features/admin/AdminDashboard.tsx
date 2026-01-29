/// <reference types="vite/client" />
import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Loader2, Check, X, Trash } from 'lucide-react';

export default function AdminDashboard() {
  const [tab, setTab] = useState<'INVITES' | 'GUESTS' | 'MODERATION'>('GUESTS');

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-slate-800">Panel de Administración</h1>
        
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            <TabButton active={tab === 'GUESTS'} onClick={() => setTab('GUESTS')}>Invitados & Mesas</TabButton>
            <TabButton active={tab === 'INVITES'} onClick={() => setTab('INVITES')}>Códigos</TabButton>
            <TabButton active={tab === 'MODERATION'} onClick={() => setTab('MODERATION')}>Moderación</TabButton>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 min-h-[500px]">
            {tab === 'GUESTS' && <GuestsManager />}
            {tab === 'INVITES' && <InvitesManager />}
            {tab === 'MODERATION' && <ModerationManager />}
        </div>
      </div>
    </div>
  );
}

function TabButton({ children, active, onClick }: any) {
    return (
        <button 
            onClick={onClick}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${active ? 'bg-primary-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
        >
            {children}
        </button>
    );
}

// --- Sub Components ---

function GuestsManager() {
    const queryClient = useQueryClient();
    const { data: guests, isLoading } = useQuery({
        queryKey: ['admin-guests'],
        queryFn: async () => {
            const { data } = await supabase.from('profiles')
                .select('*, rsvps(status), table_assignments(table_label)')
                .neq('role', 'ADMIN');
            return data || [];
        }
    });

    const assignMutation = useMutation({
        mutationFn: async ({userId, label}: {userId: string, label: string}) => {
            if(!label) await supabase.from('table_assignments').delete().eq('user_id', userId);
            else await supabase.from('table_assignments').upsert({ user_id: userId, table_label: label });
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-guests'] })
    });

    if (isLoading) return <Loader2 className="animate-spin" />;

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                    <tr>
                        <th className="px-4 py-3">Nombre</th>
                        <th className="px-4 py-3">Segmento</th>
                        <th className="px-4 py-3">RSVP</th>
                        <th className="px-4 py-3">Celíaco</th>
                        <th className="px-4 py-3">Mesa</th>
                        <th className="px-4 py-3">Acción</th>
                    </tr>
                </thead>
                <tbody>
                    {guests?.map((g: any) => (
                        <tr key={g.user_id} className="border-b hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium">{g.first_name} {g.last_name}</td>
                            <td className="px-4 py-3"><span className="px-2 py-1 rounded-full text-xs bg-slate-100">{g.segment}</span></td>
                            <td className="px-4 py-3">
                                <span className={`px-2 py-1 rounded-full text-xs ${g.rsvps?.[0]?.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                    {g.rsvps?.[0]?.status || 'PENDING'}
                                </span>
                            </td>
                            <td className="px-4 py-3">{g.is_celiac ? 'Sí' : '-'}</td>
                            <td className="px-4 py-3">
                                {g.rsvps?.[0]?.status === 'CONFIRMED' ? (
                                    <input 
                                        defaultValue={g.table_assignments?.[0]?.table_label || ''}
                                        onBlur={(e) => {
                                            if (e.target.value !== g.table_assignments?.[0]?.table_label) {
                                                assignMutation.mutate({ userId: g.user_id, label: e.target.value });
                                            }
                                        }}
                                        className="border rounded px-2 py-1 w-20"
                                        placeholder="Mesa #"
                                    />
                                ) : <span className="text-slate-400 italic">N/A</span>}
                            </td>
                            <td className="px-4 py-3 text-slate-400">{assignMutation.isPending && '...'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function InvitesManager() {
    const queryClient = useQueryClient();
    const [amount, setAmount] = useState(1);
    const [segment, setSegment] = useState<'YOUNG' | 'ADULT'>('YOUNG');

    const { data: invites } = useQuery({
        queryKey: ['admin-invites'],
        queryFn: async () => {
            const { data } = await supabase.from('invites').select('*').order('created_at', { ascending: false });
            return data || [];
        }
    });

    const generateMutation = useMutation({
        mutationFn: async () => {
            const codes = Array.from({length: amount}, () => ({
                code: `${segment.substring(0,1)}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
                segment
            }));
            const { error } = await supabase.from('invites').insert(codes);
            if(error) throw error;
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-invites'] })
    });

    return (
        <div>
            <div className="flex items-end gap-4 mb-6 bg-slate-50 p-4 rounded-lg">
                <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Segmento</label>
                    <select className="border rounded p-2" value={segment} onChange={(e: any) => setSegment(e.target.value)}>
                        <option value="YOUNG">Joven</option>
                        <option value="ADULT">Adulto</option>
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Cantidad</label>
                    <input type="number" min="1" max="50" className="border rounded p-2 w-20" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
                </div>
                <Button onClick={() => generateMutation.mutate()} isLoading={generateMutation.isPending}>Generar</Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {invites?.map((inv: any) => (
                    <div key={inv.code} className={`p-3 rounded border text-sm flex justify-between ${inv.is_used ? 'bg-slate-100 opacity-60' : 'bg-white border-primary-200'}`}>
                        <span className="font-mono font-bold">{inv.code}</span>
                        <span className="text-xs text-slate-500">{inv.segment}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ModerationManager() {
    const queryClient = useQueryClient();
    // Simplified: Just photos for this demo, same pattern for Songs/Chat
    const { data: pendingPhotos } = useQuery({
        queryKey: ['mod-photos'],
        queryFn: async () => {
            const { data } = await supabase.from('photos').select('*').eq('status', 'PENDING');
            return data || [];
        }
    });

    const modMutation = useMutation({
        mutationFn: async ({id, status}: {id: string, status: 'APPROVED' | 'REJECTED'}) => {
            await supabase.from('photos').update({ status }).eq('id', id);
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mod-photos'] })
    });

    return (
        <div>
            <h3 className="font-bold mb-4">Fotos Pendientes ({pendingPhotos?.length || 0})</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {pendingPhotos?.map((p: any) => (
                    <div key={p.id} className="relative group rounded-lg overflow-hidden aspect-square bg-black">
                        {/* Note: In real app use Signed URL */}
                        <img src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/user_photos/${p.storage_path}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => modMutation.mutate({id: p.id, status: 'APPROVED'})} className="bg-green-500 text-white p-2 rounded-full"><Check /></button>
                            <button onClick={() => modMutation.mutate({id: p.id, status: 'REJECTED'})} className="bg-red-500 text-white p-2 rounded-full"><X /></button>
                        </div>
                    </div>
                ))}
                {pendingPhotos?.length === 0 && <p className="text-slate-400 col-span-full">No hay fotos pendientes.</p>}
            </div>
        </div>
    );
}