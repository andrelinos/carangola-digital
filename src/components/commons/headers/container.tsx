interface Props {
  children?: React.ReactNode
}

export function HeaderPageContainer({ children }: Props) {
  return (
    <div className="border-border/80 bg-background/90 sticky top-0 z-50 flex w-full items-center justify-between border-b shadow-xs backdrop-blur-md print:hidden">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-2">
        {children}
      </div>
    </div>
  )
}
