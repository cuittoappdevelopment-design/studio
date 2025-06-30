import { Target } from 'lucide-react';

export function Logo() {
  return (
    <div className="flex items-center justify-center gap-2 p-2 group-data-[collapsible=icon]:-ml-1">
      <Target className="h-8 w-8 shrink-0 text-primary transition-transform duration-300 group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-6" />
      <span className="font-bold text-lg font-headline truncate transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0">
        CuittoTraining
      </span>
    </div>
  );
}
