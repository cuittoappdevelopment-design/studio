import SkillAnalyzer from '@/components/dashboard/skill-analyzer';

export default function DashboardPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold font-headline">Skill Analyzer</h1>
            <p className="text-muted-foreground mt-1">
              Enter your skills and a desired role to discover your skill gaps and get a custom learning plan.
            </p>
          </div>
          <SkillAnalyzer />
        </div>
      </main>
    </div>
  );
}
