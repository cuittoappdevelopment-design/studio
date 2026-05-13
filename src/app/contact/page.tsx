'use client';

import * as React from 'react';
import { useActionState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Target, Mail, Phone, MapPin, Menu, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { sendContactMessage, type ContactState } from './actions';
import { getMessagingSettings, type MessagingSettings } from '@/app/admin/dashboard/settings/messaging/actions';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
       {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Sending...
        </>
      ) : (
        'Send Message'
      )}
    </Button>
  );
}

const initialState: ContactState = {
    message: null,
    error: null,
};

function ContactForm() {
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(sendContactMessage, initialState);

    useEffect(() => {
        if (state?.message) {
            formRef.current?.reset();
        }
    }, [state]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Get in Touch</CardTitle>
                <CardDescription>Fill out the form below and we'll get back to you as soon as possible.</CardDescription>
            </CardHeader>
            <CardContent>
                <form ref={formRef} action={formAction} className="space-y-4">
                    {state?.error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Error</AlertTitle>
                            <AlertDescription>{state.error}</AlertDescription>
                        </Alert>
                    )}
                    {state?.message && (
                         <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            <AlertTitle>Success</AlertTitle>
                            <AlertDescription>{state.message}</AlertDescription>
                        </Alert>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="first-name">First Name</Label>
                            <Input id="first-name" name="first-name" placeholder="John" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="last-name">Last Name</Label>
                            <Input id="last-name" name="last-name" placeholder="Doe" required />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" name="email" type="email" placeholder="john.doe@example.com" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="message">Message</Label>
                        <Textarea id="message" name="message" placeholder="Your message here..." rows={5} required />
                    </div>
                    <SubmitButton />
                </form>
            </CardContent>
        </Card>
    )
}

function ContactDisabledCard() {
    return (
         <Card>
            <CardHeader>
                <CardTitle>Contact Form Unavailable</CardTitle>
                <CardDescription>We are not accepting new messages at this time.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">Please check back later or use the contact information provided.</p>
            </CardContent>
        </Card>
    )
}


export default function ContactPage() {
  const [companyDetails, setCompanyDetails] = React.useState<CompanyDetails | null>(null);
  const [messagingSettings, setMessagingSettings] = React.useState<MessagingSettings | null>(null);

  React.useEffect(() => {
    getCompanyDetails().then(setCompanyDetails);
    getMessagingSettings().then(setMessagingSettings);
  }, []);
  
  const appName = companyDetails?.appName || 'CuittoTraining';
  const isContactFormDisabled = messagingSettings?.status === 'disabled' || messagingSettings?.status === 'admin_only';

  return (
    <div className="flex flex-col min-h-screen">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
              {companyDetails?.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={companyDetails.logoUrl}
                  alt={`${appName} Logo`}
                  className="h-8 w-8 shrink-0 object-contain"
                />
              ) : (
                <Target className="h-8 w-8 text-primary" />
              )}
              <span className="text-xl font-bold font-headline">{appName}</span>
          </Link>
          <nav className="hidden md:flex items-center gap-2">
            <Button asChild variant="ghost">
                <Link href="/courses">Courses</Link>
            </Button>
            <Button asChild variant="ghost">
                <Link href="/contact">Contact</Link>
            </Button>
          </nav>
          <div className="hidden md:flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/login">
                Sign In
              </Link>
            </Button>
            <Button asChild>
                <Link href="/signup">
                    Sign Up
                </Link>
            </Button>
          </div>
          <div className="md:hidden">
              <Sheet>
                  <SheetTrigger asChild>
                      <Button variant="ghost" size="icon">
                          <Menu className="h-6 w-6" />
                          <span className="sr-only">Toggle navigation menu</span>
                      </Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                      <SheetHeader className="sr-only">
                          <SheetTitle>Navigation Menu</SheetTitle>
                      </SheetHeader>
                      <div className="grid gap-4 p-4">
                           <Link href="/" className="flex items-center gap-2">
                              <Target className="h-6 w-6 text-primary" />
                              <span className="text-lg font-bold font-headline">{appName}</span>
                          </Link>
                          <nav className="grid gap-2">
                              <Button asChild variant="ghost" className="justify-start">
                                  <Link href="/courses">Courses</Link>
                              </Button>
                              <Button asChild variant="ghost" className="justify-start">
                                  <Link href="/contact">Contact</Link>
                              </Button>
                          </nav>
                          <div className="grid gap-2">
                              <Button asChild>
                                <Link href="/login">Sign In</Link>
                              </Button>
                              <Button asChild variant="outline">
                                <Link href="/signup">Sign Up</Link>
                              </Button>
                          </div>
                      </div>
                  </SheetContent>
              </Sheet>
          </div>
        </div>
      </header>
      <main className="flex-1 bg-background py-12 md:py-20">
        <section className="container px-4 md:px-6">
          <div className="mb-12 text-center">
            <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl font-headline text-primary">
              Contact Us
            </h1>
            <p className="mx-auto max-w-[700px] text-foreground/80 md:text-xl mt-4">
              Have questions? We'd love to hear from you.
            </p>
          </div>
          <div className="grid gap-12 md:grid-cols-2 max-w-4xl mx-auto">
            {isContactFormDisabled ? <ContactDisabledCard /> : <ContactForm />}
            <div className="space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Our Contact Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-start gap-4">
                            <MapPin className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold">Address</h3>
                                <p className="text-muted-foreground">{companyDetails?.address || '123 CuittoTraining Way, Tech City, 12345'}</p>
                            </div>
                        </div>
                         <div className="flex items-start gap-4">
                            <Phone className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold">Phone</h3>
                                <p className="text-muted-foreground">{companyDetails?.phone || '(123) 456-7890'}</p>
                                {companyDetails?.phone2 && (
                                  <p className="text-muted-foreground mt-1">{companyDetails.phone2}</p>
                                )}
                            </div>
                        </div>
                        {companyDetails?.whatsapp && (
                           <div className="flex items-start gap-4">
                                <Phone className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                                <div>
                                    <h3 className="font-semibold">WhatsApp</h3>
                                    <p className="text-muted-foreground">{companyDetails.whatsapp}</p>
                                </div>
                            </div>
                        )}
                         <div className="flex items-start gap-4">
                            <Mail className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold">Email</h3>
                                <p className="text-muted-foreground">{companyDetails?.email || 'contact@cuittotraining.com'}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
          </div>
        </section>
      </main>
      <footer className="py-6 w-full">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-muted-foreground">
          <p>© 2024 {appName}. All rights reserved.</p>
          <p className="mt-2">
            <Link href="/admin/login" className="hover:underline">Admin Login</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
