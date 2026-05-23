import { useRouter } from 'next/router'
import { useEffect } from 'react'

export default function Calls() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/dashboard')
  }, [router])
  return null
}
