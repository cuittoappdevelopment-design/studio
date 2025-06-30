import { Target } from 'lucide-react';

type LogoProps = {
    appName?: string | null;
    logoUrl?: string | null;
}

export function Logo({ appName, logoUrl }: LogoProps) {
  const name = appName || 'CuittoTraining';

  return (
    <div className="flex items-center justify-center gap-2 p-2 group-data-[collapsible=icon]:-ml-1">
      {logoUrl ? (
        // Using img tag to avoid next/image domain configuration for user-provided URLs
        // In a real app, you'd want to handle image uploads to your own storage
        // eslint-disable-next-line @next/next/no-img-element
        <img 
          src={logoUrl} 
          alt={`${name} Logo`} 
          className="h-8 w-8 shrink-0 object-contain transition-transform duration-300 group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-6"
        />
      ) : (
        <Target className="h-8 w-8 shrink-0 text-primary transition-transform duration-300 group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-6" />
      )}
      <span className="font-bold text-lg font-headline truncate transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0">
        {name}
      </span>
    </div>
  );
}
