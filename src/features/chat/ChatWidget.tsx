import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/features/auth/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Send, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ChatWidget() {
    const { profile } = useAuth();
    const queryClient = useQueryClient();
    const [msgText, setMsgText] = useState('');
    const scrollRef = useRef<HTMLDivElement>(null);

    // Fetch initial messages
    const { data: messages = [] } = useQuery({
        queryKey: ['chat'],
        queryFn: async () => {
            const { data } = await supabase
                .from('chat_messages')
                .select('*, profiles(first_name, last_name, avatar_url)')
                .eq('status', 'VISIBLE')
                .order('created_at', { ascending: true })
                .limit(50);
            return data || [];
        }
    });

    // Send Message Mutation
    const sendMutation = useMutation({
        mutationFn: async (text: string) => {
            const { error } = await supabase.from('chat_messages').insert({
                user_id: profile!.user_id,
                room_id: 1, // General
                text
            });
            if (error) throw error;
        },
        onSuccess: () => setMsgText('')
    });

    // Realtime Subscription
    useEffect(() => {
        const channel = supabase
            .channel('public:chat_messages')
            .on('postgres_changes', { 
                event: 'INSERT', 
                schema: 'public', 
                table: 'chat_messages',
                filter: 'status=eq.VISIBLE'
            }, (payload) => {
                // Optimistically fetch new profile info or just Invalidate
                queryClient.invalidateQueries({ queryKey: ['chat'] });
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [queryClient]);

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!msgText.trim()) return;
        sendMutation.mutate(msgText);
    };

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] md:h-[600px] bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
            <div className="p-4 bg-primary-50 border-b border-primary-100">
                <h3 className="font-bold text-primary-800">Chat General</h3>
            </div>
            
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg: any) => {
                    const isMe = msg.user_id === profile?.user_id;
                    return (
                        <div key={msg.id} className={cn("flex gap-2 max-w-[80%]", isMe ? "ml-auto flex-row-reverse" : "")}>
                            <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden bg-slate-200">
                                {msg.profiles?.avatar_url 
                                    ? <img src={msg.profiles.avatar_url} className="w-full h-full object-cover"/> 
                                    : <User className="w-full h-full p-1 text-slate-500" />
                                }
                            </div>
                            <div>
                                <div className={cn(
                                    "p-3 rounded-2xl text-sm",
                                    isMe ? "bg-primary-500 text-white rounded-tr-none" : "bg-slate-100 text-slate-800 rounded-tl-none"
                                )}>
                                    <p className="font-bold text-[10px] opacity-70 mb-0.5">
                                        {msg.profiles?.first_name}
                                    </p>
                                    {msg.text}
                                </div>
                                <span className="text-[10px] text-slate-400 mt-1 block text-right">
                                    {new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <form onSubmit={handleSubmit} className="p-3 border-t bg-slate-50 flex gap-2">
                <input 
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm focus:outline-none focus:border-primary-500"
                    placeholder="Escribe un mensaje..."
                />
                <Button type="submit" size="sm" className="rounded-full w-10 h-10 p-0" disabled={sendMutation.isPending || !msgText.trim()}>
                    <Send size={18} />
                </Button>
            </form>
        </div>
    );
}