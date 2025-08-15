"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { createClient } from '@supabase/supabase-js'
import type { Session, User } from '@supabase/supabase-js' // Tipos oficiais do Supabase

// Cliente Supabase criado uma única vez
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
)

// Tipagem do que o contexto vai fornecer
interface AuthContextType {
  session: Session | null
  user: User | null
  login: (email: string, password: string) => Promise<{ success: boolean; error: string | null }>
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error: string | null }>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 1. Busca a sessão inicial quando o app carrega
    const getInitialSession = async () => {
      const { data, error } = await supabase.auth.getSession()
      setSession(data.session)
      setUser(data.session?.user ?? null)
      setLoading(false)

      if(error){
        console.error("Erro ao buscar sessão:", error.message)
      }
    }

    getInitialSession()

    // 2. Ouve em tempo real por mudanças na autenticação (login, logout, etc.)
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        setLoading(false)
      },
    )

    // 3. Limpa o "ouvinte" quando o componente não for mais necessário
    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [])

  // Função de Login REAL
  const login = async (email: string, password: string) => {
    setLoading(true)
    const { error } = await supabase
      .auth
      .signInWithPassword({ email, password })
    setLoading(false)
    if (error) {
      console.error("Erro de login:", error.message)
      return { success: false, error: error.message }
    }
    console.log("Usuário logado com sucesso:", email)
    return { success: true, error: null }
  }

  // Função de Cadastro REAL
  const register = async (name: string, email: string, password: string) => {
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Você pode passar dados extras aqui, que irão para user_metadata
        data: {
          name: name,
        },
      },
    })
    setLoading(false)
    if (error) {
      console.error("Erro de cadastro:", error.message)
      return { success: false, error: error.message }
    }
    // Opcional: Tratar o caso em que a confirmação de email está ativada
    if(data.user && data.user.identities && data.user.identities.length === 0){
       return { success: true, error: "Usuário já existe. Por favor, faça login."}
    }
    return { success: true, error: null }
  }

  // Função de Login com Google REAL
  const loginWithGoogle = async () => {
    setLoading(true)
    await supabase
      .auth
      .signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })
  }

  // Função de Logout REAL
  const logout = async () => {
    await supabase.auth.signOut()
    // O onAuthStateChange vai cuidar de atualizar os estados
  }

  const value = {
    session,
    user,
    login,
    register,
    loginWithGoogle,
    logout,
    loading,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Hook para usar o contexto
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider")
  }
  return context
}