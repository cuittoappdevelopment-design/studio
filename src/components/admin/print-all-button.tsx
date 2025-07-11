
'use client';

import { Button } from "../ui/button";
import { Printer } from "lucide-react";

export default function PrintAllButton() {
    const handlePrintAll = () => {
        const body = document.body;
        body.classList.add('print-active');
        
        const cleanup = () => {
            body.classList.remove('print-active');
            window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup, { once: true });

        window.print();
    };

    return (
        <Button onClick={handlePrintAll} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" />
            Print All Statements
        </Button>
    );
}
