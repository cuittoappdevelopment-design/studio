
'use client';

import { Button } from "../ui/button";
import { Printer } from "lucide-react";

export default function PrintAllButton() {
    const handlePrintAll = () => {
        window.print();
    };

    return (
        <Button onClick={handlePrintAll} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" />
            Print All Certificates
        </Button>
    );
}
