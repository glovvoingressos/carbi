-- Adotada do histórico do projeto Supabase (aplicada originalmente fora deste repositório).

-- Add phone column to users table
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS phone text;

-- Add comment for documentation
COMMENT ON COLUMN public.users.phone IS 'User phone number for WhatsApp contact';
