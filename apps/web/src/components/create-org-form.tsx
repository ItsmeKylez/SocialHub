'use client'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `${base || 'org'}-${Math.random().toString(36).slice(2, 6)}`
}

export function CreateOrgForm() {
  const router = useRouter()
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(undefined)
    const name = String(new FormData(e.currentTarget).get('name') ?? '').trim()
    if (!name) return setError('Enter a name for your workspace.')
    setPending(true)
    const { data, error: err } = await authClient.organization.create({ name, slug: slugify(name) })
    if (err || !data) {
      setPending(false)
      return setError(err?.message ?? 'Could not create the workspace.')
    }
    await authClient.organization.setActive({ organizationId: data.id })
    router.replace('/dashboard')
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field id="name" label="Workspace name">
        <Input id="name" name="name" placeholder="Acme Media" required maxLength={80} />
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Creating…' : 'Create workspace'}
      </Button>
    </form>
  )
}
