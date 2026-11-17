import React, { useState, useRef, useEffect } from 'react';

interface Option {
    value: string;
    label: string;
}

interface MultiSelectProps {
    options: Option[];
    value: string[];
    onChange: (value: string[]) => void;
    placeholder?: string;
}

const MultiSelect: React.FC<MultiSelectProps> = ({ options, value, onChange, placeholder = 'Seçiniz' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleOptionClick = (optionValue: string) => {
        const newValue = value.includes(optionValue)
            ? value.filter((v) => v !== optionValue)
            : [...value, optionValue];
        onChange(newValue);
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange([]);
    };

    return (
        <div ref={containerRef} style={{ position: 'relative', minWidth: '200px' }}>
            <div
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #ddd',
                    backgroundColor: '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    minHeight: '38px',
                    boxSizing: 'border-box'
                }}
            >
                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginRight: '8px' }}>
                    {value.length > 0
                        ? `${value.length} seçildi`
                        : <span style={{ color: '#999' }}>{placeholder}</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    {value.length > 0 && (
                        <span
                            onClick={handleClear}
                            style={{
                                marginRight: '8px',
                                color: '#999',
                                fontSize: '18px',
                                lineHeight: '1',
                                cursor: 'pointer'
                            }}
                            title="Temizle"
                        >
                            &times;
                        </span>
                    )}
                    <span style={{ fontSize: '12px', color: '#666' }}>▼</span>
                </div>
            </div>

            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    backgroundColor: '#fff',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    marginTop: '4px',
                    maxHeight: '200px',
                    overflowY: 'auto',
                    zIndex: 1000,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}>
                    {options.map((option) => (
                        <div
                            key={option.value}
                            onClick={() => handleOptionClick(option.value)}
                            style={{
                                padding: '8px 12px',
                                cursor: 'pointer',
                                backgroundColor: value.includes(option.value) ? '#e3f2fd' : 'transparent',
                                color: value.includes(option.value) ? '#1976d2' : '#333',
                                display: 'flex',
                                alignItems: 'center'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = value.includes(option.value) ? '#e3f2fd' : '#f5f5f5'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = value.includes(option.value) ? '#e3f2fd' : 'transparent'}
                        >
                            <input
                                type="checkbox"
                                checked={value.includes(option.value)}
                                readOnly
                                style={{ marginRight: '8px', pointerEvents: 'none' }}
                            />
                            {option.label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MultiSelect;
