import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/lib/supabaseClient';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { Gift, Lock, Mail, ArrowRight, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Zod Schemas
const codeSchema = z.object({ code: z.string().min(3, "Código muy corto") });
const emailSchema = z.object({ email: z.string().email("Email inválido") });
const otpSchema = z.object({ token: z.string().length(6, "Debe tener 6 dígitos") });

export default function AuthPage() {
  const [step, setStep] = useState<'CODE' | 'EMAIL' | 'OTP'>('CODE');
  const [inviteCode, setInviteCode] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  // Logic Handlers
  const handleCodeSubmit = async (data: { code: string }) => {
    setIsLoading(true);
    setErrorMsg('');
    // Optional: Pre-validate code exists? No, do it at claim time to avoid leaking valid codes easily.
    // Just simple check or trusting simplicity. 
    // Let's just move to Email.
    setInviteCode(data.code.toUpperCase());
    setStep('EMAIL');
    setIsLoading(false);
  };

  const handleEmailSubmit = async (data: { email: string }) => {
    setIsLoading(true);
    setErrorMsg('');
    const { error } = await supabase.auth.signInWithOtp({ email: data.email });
    if (error) {
      setErrorMsg(error.message);
    } else {
      setEmail(data.email);
      setStep('OTP');
    }
    setIsLoading(false);
  };

  const handleOtpSubmit = async (data: { token: string }) => {
    setIsLoading(true);
    setErrorMsg('');
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: data.token,
      type: 'email',
    });

    if (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
      return;
    }

    // Auth Successful. Now Claim Code.
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('claim_invite_code', {
        p_code: inviteCode,
      });

      if (rpcError) throw rpcError;
      
      // Type assertion for RPC response
      const response = rpcData as { success: boolean; error?: string };

      if (!response.success) {
        // If code invalid/used but auth worked, user is logged in but without profile linked to invite
        // Handle gracefully: maybe they are an admin or re-logging in
        if (response.error === 'Code already used') {
            // Check if it was THIS user
            navigate('/');
            return;
        }
        setErrorMsg(response.error || 'Error reclamando código');
        await supabase.auth.signOut(); // Force logout so they try again
      } else {
        navigate('/'); // Go to home (will redirect to profile setup)
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Error de conexión');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-500 to-primary-900 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-secondary-500 to-primary-500" />
        
        <div className="flex justify-center mb-6">
          <div className="bg-primary-100 p-3 rounded-full">
            <Gift className="w-8 h-8 text-primary-600" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center text-slate-800 mb-2">Gemma 15</h1>
        <p className="text-center text-slate-500 mb-8">
          {step === 'CODE' && 'Ingresa tu código de invitación'}
          {step === 'EMAIL' && 'Ingresa tu email para verificar'}
          {step === 'OTP' && 'Revisa tu correo e ingresa el código'}
        </p>

        {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm text-center">
                {errorMsg}
            </div>
        )}

        {step === 'CODE' && <StepCode onSubmit={handleCodeSubmit} isLoading={isLoading} />}
        {step === 'EMAIL' && <StepEmail onSubmit={handleEmailSubmit} isLoading={isLoading} onBack={() => setStep('CODE')} />}
        {step === 'OTP' && <StepOtp onSubmit={handleOtpSubmit} isLoading={isLoading} email={email} onBack={() => setStep('EMAIL')} />}

      </motion.div>
    </div>
  );
}

// Sub-forms
function StepCode({ onSubmit, isLoading }: any) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(codeSchema) });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Código de Invitación</label>
        <div className="relative">
            <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input {...register('code')} className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none uppercase tracking-widest" placeholder="EJ: GUEST123" />
        </div>
        {errors.code && <p className="text-red-500 text-xs mt-1">{String(errors.code.message)}</p>}
      </div>
      <Button type="submit" className="w-full" isLoading={isLoading}>Continuar <ArrowRight className="ml-2 w-4 h-4" /></Button>
    </form>
  );
}

function StepEmail({ onSubmit, isLoading, onBack }: any) {
    const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(emailSchema) });
    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
            <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                <input {...register('email')} type="email" className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" placeholder="tu@email.com" />
            </div>
            {errors.email && <p className="text-red-500 text-xs mt-1">{String(errors.email.message)}</p>}
            </div>
            <div className="flex gap-2 mt-4">
                <Button type="button" variant="ghost" onClick={onBack}>Volver</Button>
                <Button type="submit" className="flex-1" isLoading={isLoading}>Enviar Código</Button>
            </div>
        </motion.div>
      </form>
    );
}

function StepOtp({ onSubmit, isLoading, email, onBack }: any) {
    const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(otpSchema) });
    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
            <div className="text-sm text-center bg-blue-50 text-blue-700 p-2 rounded mb-4">
                Enviamos un código de 6 dígitos a <strong>{email}</strong>
            </div>
            <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Código de Seguridad</label>
            <input {...register('token')} type="text" maxLength={6} className="w-full px-4 py-3 text-center text-2xl tracking-[0.5em] border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" placeholder="000000" />
            {errors.token && <p className="text-red-500 text-xs mt-1">{String(errors.token.message)}</p>}
            </div>
            <div className="flex gap-2 mt-4">
                <Button type="button" variant="ghost" onClick={onBack}>Volver</Button>
                <Button type="submit" className="flex-1" isLoading={isLoading}>Ingresar</Button>
            </div>
        </motion.div>
      </form>
    );
}