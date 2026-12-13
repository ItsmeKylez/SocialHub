'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter()
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const isSignUp = mode === 'sign-up'

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(undefined)
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    setPending(true)
    const { error: err } = isSignUp
      ? await authClient.signUp.email({ email, password, name: String(form.get('name') ?? '') })
      : await authClient.signIn.email({ email, password })
    setPending(false)
    if (err) {
      setError(err.message ?? 'Something went wrong. Please try again.')
      return
    }
    router.replace('/dashboard')
    router.refresh()
  }

  return (
    <Card>
      <h1 className="mb-1 text-lg font-semibold">{isSignUp ? 'Create your account' : 'Sign in'}</h1>
      <p className="mb-6 text-sm text-muted">
        {isSignUp ? 'Start managing your social publishing.' : 'Welcome back.'}
      </p>
      <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
        {isSignUp ? (
          <Field id="name" label="Name">
            <Input id="name" name="name" autoComplete="name" required />
          </Field>
        ) : null}
        <Field id="email" label="Email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field id="password" label="Password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            minLength={isSignUp ? 12 : undefined}
            required
          />
          {isSignUp ? <p className="text-xs text-muted">At least 12 characters.</p> : null}
        </Field>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {isSignUp ? 'Already have an account? ' : 'New to SocialHub? '}
        <Link className="text-accent-2 hover:underline" href={isSignUp ? '/sign-in' : '/sign-up'}>
          {isSignUp ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </Card>
  )
}
