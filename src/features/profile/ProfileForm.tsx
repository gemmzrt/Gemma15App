import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/lib/supabaseClient';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { Camera } from 'lucide-react';

const profileSchema = z.object({
  first_name: z.string().min(2, 'Nombre requerido'),
  last_name: z.string().min(2, 'Apellido requerido'),
  is_celiac: z.boolean(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfileForm() {
  const { profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(profile?.avatar_url || null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      first_name: profile?.first_name || '',
      last_name: profile?.last_name || '',
      is_celiac: profile?.is_celiac || false,
    }
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (data: ProfileFormValues) => {
    if (!profile) return;
    setIsSubmitting(true);

    try {
      let avatar_path = profile.avatar_url;

      if (avatarFile) {
        const fileExt = avatarFile.name.split('.').pop();
        const fileName = `${profile.user_id}/${Math.random()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, avatarFile, { upsert: true });

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);
        avatar_path = publicUrl;
      }

      const { error } = await supabase.from('profiles').update({
        first_name: data.first_name,
        last_name: data.last_name,
        is_celiac: data.is_celiac,
        avatar_url: avatar_path,
        updated_at: new Date().toISOString(),
      }).eq('user_id', profile.user_id);

      if (error) throw error;

      await refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['profile'] });

    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Error al guardar perfil');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-xl shadow-sm">
      <h2 className="text-xl font-bold mb-4 text-center">Completa tu Perfil</h2>
      <p className="text-sm text-gray-500 mb-6 text-center">Necesitamos estos datos para recibirte mejor en la fiesta.</p>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        
        <div className="flex flex-col items-center">
            <div className="relative w-24 h-24 rounded-full bg-slate-100 overflow-hidden border-2 border-primary-100 group">
                {preview ? (
                    <img src={preview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                    <div className="flex items-center justify-center h-full text-slate-400">
                        <Camera />
                    </div>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFileChange} />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs">
                    Cambiar
                </div>
            </div>
            <span className="text-xs text-slate-500 mt-2">Foto de perfil (opcional)</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-slate-700">Nombre</label>
                <input {...register('first_name')} className="mt-1 block w-full border rounded-md p-2" />
                {errors.first_name && <p className="text-red-500 text-xs">{errors.first_name.message}</p>}
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-700">Apellido</label>
                <input {...register('last_name')} className="mt-1 block w-full border rounded-md p-2" />
                {errors.last_name && <p className="text-red-500 text-xs">{errors.last_name.message}</p>}
            </div>
        </div>

        <div className="flex items-center space-x-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
            <input type="checkbox" {...register('is_celiac')} id="celiac" className="h-4 w-4 text-primary-600 rounded" />
            <label htmlFor="celiac" className="text-sm text-slate-700">Soy celíaco/a (Sin TACC)</label>
        </div>

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
            {profile?.first_name ? 'Actualizar' : 'Comenzar'}
        </Button>
      </form>
    </div>
  );
}