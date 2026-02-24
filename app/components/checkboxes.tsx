import { useState } from 'react';

const listsInvestee: string[] = ["OHCHR23","OHCHR25","UNSR_OPT","DBIO24","DBIO25"];

export default function CheckBoxes() {
    const [selectedLists, setSelectedLists] = useState<string[]>([]);
    const handleCheckboxChange = (listName: string) => {
        setSelectedLists( prev =>
            prev.includes(listName) ? prev.filter(item => item !== listName) : [...prev, listName]
        );
    };
    const buildQueryString = () => {
        const params = new URLSearchParams();
        selectedLists.forEach(list => {
        params.append(list, '1');
        });
        return params.toString();
    };
    return (
        <fieldset name="lists">
        <legend>Lists:</legend>
        {listsInvestee.map((l) => (
            <div key={l}>
            <input 
                type="checkbox" id={l} name={l} value={l} 
                checked={selectedLists.includes(l)}
                onChange={() => handleCheckboxChange(l)}
            />
            <label htmlFor={l}>{l}</label>
            </div>
        ))}
        {selectedLists.length > 0 && (
            <div>
            <p>Query string: https:://api.freeports.org/investments?{buildQueryString()}</p>
            </div>
        )}
        </fieldset>
    );
}