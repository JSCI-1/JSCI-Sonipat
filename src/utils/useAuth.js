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
      is_admin: localStorage.getItem('user_is_admin') === 'true',  // Parse as boolean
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
    localStorage.removeItem('user_is_admin')
    document.cookie = 'auth_token=; path=/; max-age=0'
    router.push('/login')
  }

  return { user, loading, logout }
}
