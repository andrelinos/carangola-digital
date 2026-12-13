import { LogOut } from 'iconoir-react'
import { getServerSession } from 'next-auth/next'
import { manageAuth } from '@/actions/manage-auth'
import { Button } from '@/components/ui/button'
import { authOptions } from '@/lib/auth'

export async function LogInOutButton() {
  const session = await getServerSession(authOptions)
  const _user = session?.user

  return (
    <div className="flex w-full items-center justify-end gap-2">
      <form action={manageAuth} className="w-full">
        <Button type="submit" variant="ghost" className="w-full">
          {session ? (
            <div className="flex w-full items-center justify-end gap-2">
              <span className="text-muted-foreground">Sair</span>
              <LogOut className="text-foreground size-6 stroke-1 hover:cursor-pointer" />
            </div>
          ) : (
            <div className="flex w-full items-center justify-end gap-2">
              <span className="text-muted-foreground">Entrar</span>
              <LogOut className="text-foreground size-6 stroke-1 hover:cursor-pointer" />
            </div>
          )}
        </Button>
      </form>
    </div>
  )
}
