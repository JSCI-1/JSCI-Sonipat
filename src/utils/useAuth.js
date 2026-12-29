import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export function useAuth() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    
    if (!token) {
      router.push('/login')
      return
    }

    const user = {
      name: localStorage.getItem('user_name'),
      phone: localStorage.getItem('user_phone'),
      role: localStorage.getItem('user_role'),
      department: localStorage.getItem('user_department'),
      designation: localStorage.getItem('user_designation'),
    }

    setUser(user)
    setLoading(false)
  }, [router])

  const logout = () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_name')
    localStorage.removeItem('user_phone')
    localStorage.removeItem('user_role')
    localStorage.removeItem('user_department')
    localStorage.removeItem('user_designation')
    document.cookie = 'auth_token=; path=/; max-age=0'
    document.cookie = 'user_role=; path=/; max-age=0'
    router.push('/login')
  }

  return { user, loading, logout }
}
