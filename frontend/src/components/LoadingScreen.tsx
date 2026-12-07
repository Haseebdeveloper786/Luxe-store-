export default function LoadingScreen({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#0a0a0b]">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-gray-200 dark:border-dark-border border-t-gold rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[11px] uppercase tracking-[0.18em] text-secondary">{message}</p>
      </div>
    </div>
  )
}
