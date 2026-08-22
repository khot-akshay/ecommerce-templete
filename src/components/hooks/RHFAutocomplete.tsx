import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Plus, X, ChevronDown, Loader2 } from 'lucide-react';
import { useDebounce } from 'use-debounce';

import { useController } from 'react-hook-form';
import { Controller } from 'react-hook-form';

import { useDispatch } from 'react-redux';
import axiosInstance from "@/config/service/axios";

interface PaginatedAutocompleteProps {
  apiUrl?: string;
  valuePath?: string;
  defaultFilters?: any;
  labelKey?: string;
  valueKey?: string;
  onSelect?: (value: any) => void;
  preselectedValues?: any;
  preSelectedObject?: any;
  dataRootPath?: string;
  pageParamName?: string;
  limitParamName?: string;
  queryParamName?: string;
  pageSize?: number;
  pageStartIndex?: number;
  fetchOnOpen?: boolean;
  minSearchLength?: number;
  includePreselectedInOptions?: boolean;
  control?: any;
  name?: string;
  label?: string;
  mandatory?: boolean;
  label_header?: string;
  addbtn?: boolean;
  button_label?: string;
  handlebtnclick?: () => void;
  placeholder?: string;
  options?: any[];
  settemplatevalue?: (value: any) => void;
  [key: string]: any;
}

const PaginatedAutocomplete: React.FC<PaginatedAutocompleteProps> = ({
  apiUrl,
  valuePath = "data",
  defaultFilters = {},
  labelKey = "name",
  valueKey = "id",
  onSelect,
  preselectedValues = null,
  preSelectedObject = null,
  dataRootPath = 'data',
  pageParamName = 'pageNo',
  limitParamName = 'limit',
  queryParamName = 'global_search',
  pageSize = 5,
  pageStartIndex = 1,
  fetchOnOpen = true,
  minSearchLength = 0,
  includePreselectedInOptions = false,
  control,
  name = '',
  label,
  mandatory,
  label_header,
  addbtn,
  button_label,
  handlebtnclick,
  placeholder,
  options = [],
  settemplatevalue,
  ...rest
}) => {
  const [apiOptions, setApiOptions] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const [page, setPage] = useState(pageStartIndex);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const firstTimeDonePending = useRef(true);
  const [opened, setOpened] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Form control logic
  const formControl = useController(
    control && name
      ? {
        name,
        control: control as any,
        defaultValue: '',
        // forward any react-hook-form rules via props.rules
        rules: (rest as any)?.rules,
      }
      : { name: '', control: { _isFake: true } as any, defaultValue: '' }
  );

  const isMultiple = Boolean((rest as any)?.multiple);
  const value = formControl?.field.value ?? (isMultiple ? [] : null);
  const onChange = formControl?.field.onChange || (() => { });
  const invalid = formControl?.fieldState.invalid || false;
  const error = formControl?.fieldState.error;

  const dispatch = useDispatch();

  // Get display value helper
  const getDisplayValue = useCallback((option: any) => {
    if (!option) return '';
    if (typeof option === 'string') return option;
    return option?.label || option?.[labelKey] || String(option ?? '');
  }, [labelKey]);

  // Use static options if provided, otherwise use API options
  const currentOptions = useMemo(() => {
    // Determine the base set of options: props.options OR api-fetched options
    const baseOptions = (options && options.length > 0) ? options : apiOptions;
    
    // If an API URL is provided, we assume the server handles all filtering
    // based on debouncedSearchTerm. So we just return the base set.
    if (apiUrl) return baseOptions;
    
    // For local filtering (static options), use the immediate searchTerm
    const trimmedSearch = (searchTerm || "").trim().toLowerCase();
    
    // If search is empty, show everything
    if (!trimmedSearch) return baseOptions;
    
    // Filter the base set based on the calculated display label
    return baseOptions.filter(option => {
      const displayLabel = getDisplayValue(option);
      return typeof displayLabel === 'string' && displayLabel.toLowerCase().includes(trimmedSearch);
    });
  }, [options, apiOptions, apiUrl, searchTerm, getDisplayValue]);

  // Fetch API data
  const getValueByStringPath = (obj: any, path: string) => {
    return path.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), obj);
  }

  const fetchOptions = useCallback(async (search = "", pageNumber = pageStartIndex, noPagination = false) => {
    if (!noPagination && !hasMore && pageNumber !== pageStartIndex) return;
    setLoading(true);
    const rawLimit = (defaultFilters && typeof defaultFilters[limitParamName] !== 'undefined')
      ? defaultFilters[limitParamName]
      : pageSize;
    const effectiveLimit = Number(rawLimit) > 0 ? Number(rawLimit) : 10;

    let params: any = {
      [queryParamName]: search,
      ...defaultFilters
    };
    if (!noPagination) {
      params[pageParamName] = pageNumber;
      params[limitParamName] = effectiveLimit;
    }

    // Reset options on a brand-new search/page
    if (!noPagination && pageNumber === pageStartIndex) {
      setApiOptions([]);
    }
    if (includePreselectedInOptions && preSelectedObject && firstTimeDonePending.current) {
      setApiOptions([preSelectedObject]);
      firstTimeDonePending.current = false;
    } else if (preselectedValues) {
      params['getPreselectedKey'] = valueKey;
      params['getPreselectedValues'] = preselectedValues;
    }

    try {
      const response = await axiosInstance.get(apiUrl!, {
        params: params,
      });

      // Resolve data root (commonly 'data') then pick list via valuePath (e.g., 'tag')
      const rootObj = dataRootPath ? getValueByStringPath(response, dataRootPath) : response;
      const newOptions = getValueByStringPath(rootObj, valuePath) || [];

      setApiOptions((prev) => {
        const mergedOptions = [...prev];
        newOptions.forEach((newOption: any) => {
          if (!mergedOptions.some((opt) => opt[valueKey] === newOption[valueKey])) {
            mergedOptions.push(newOption);
          }
        });
        return mergedOptions;
      });

      // Stop when the server returns fewer than the requested page size
      setHasMore(noPagination ? false : (Array.isArray(newOptions) && newOptions.length === effectiveLimit));
    } catch (error) {
      console.error("Error fetching data", error);
    }

    setLoading(false);
  }, [hasMore, defaultFilters, includePreselectedInOptions, preSelectedObject, preselectedValues, valueKey, apiUrl, valuePath, limitParamName, pageParamName, pageSize, queryParamName, pageStartIndex]);

  // Fetch options when search term changes
  useEffect(() => {
    if (!apiUrl) return;
    if (options && options.length) return;
    if (fetchOnOpen && !opened) return;
    const validLength = (debouncedSearchTerm || '').length >= (minSearchLength || 0);
    if (validLength && (debouncedSearchTerm || '').length > 0) {
      setPage(pageStartIndex);
      setHasMore(false);
      fetchOptions(debouncedSearchTerm, pageStartIndex, true);
    }
  }, [debouncedSearchTerm, fetchOptions, apiUrl, fetchOnOpen, opened, minSearchLength]);

  // Handle pagination on scroll
  const handleScroll = (event: any) => {
    const listboxNode = event.target;
    if (listboxNode.scrollTop + listboxNode.clientHeight >= listboxNode.scrollHeight - 20) {
      if (!loading && hasMore) {
        setPage((prev) => prev + 1);
      }
    }
  };

  // Fetch options when page changes
  useEffect(() => {
    if (options && options.length) return;
    if ((debouncedSearchTerm || '').length > 0) return;
    if (page > pageStartIndex && apiUrl && (!fetchOnOpen || opened)) {
      fetchOptions(debouncedSearchTerm, page);
    }
  }, [page, fetchOptions, debouncedSearchTerm, apiUrl, fetchOnOpen, opened, pageStartIndex]);

  // Handle template value changes
  React.useEffect(() => {
    if (typeof settemplatevalue === 'function') {
      settemplatevalue(value);
    }
    // dispatch(setSelectedTemplate(value));
  }, [value, settemplatevalue]);


  // Handle option selection
  const handleOptionSelect = (selectedOption: any) => {
    if (isMultiple) {
      const currentValue = Array.isArray(value) ? value : [];
      const isSelected = currentValue.some((item: any) => {
        const optKey = item?.value ?? item?.id ?? item;
        const selKey = selectedOption?.value ?? selectedOption?.id ?? selectedOption;
        return String(optKey) === String(selKey);
      });

      if (isSelected) {
        const newValue = currentValue.filter((item: any) => {
          const optKey = item?.value ?? item?.id ?? item;
          const selKey = selectedOption?.value ?? selectedOption?.id ?? selectedOption;
          return String(optKey) !== String(selKey);
        });
        onChange(newValue);
      } else {
        onChange([...currentValue, selectedOption]);
      }
      setInputValue('');
      setSearchTerm(''); // Reset search after selection in multiple mode
    } else {
      onChange(selectedOption);
      setOpened(false);
      setInputValue('');
      setSearchTerm(''); // Reset search after selection in single mode
    }

    if (typeof settemplatevalue === 'function') {
      settemplatevalue(selectedOption);
    }
    // dispatch(setSelectedTemplate(selectedOption));
    if (onSelect) {
      onSelect(selectedOption);
    }
  };

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    setSearchTerm(newValue);
  };

  // Handle dropdown toggle
  const toggleDropdown = () => {
    if (!opened) {
      setOpened(true);
      if (fetchOnOpen && apiUrl && !options.length && !initialLoaded) {
        setPage(pageStartIndex);
        setHasMore(true);
        fetchOptions('', pageStartIndex);
        setInitialLoaded(true);
      }
    } else {
      setOpened(false);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpened(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="w-full space-y-1">
      {/* Label */}
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700"
        >
          {label}
          {mandatory && <span className="text-red-600 ml-1">*</span>}
        </label>
      )}

      {/* Label Header */}
      {label_header && (
        <p className="text-sm text-gray-500 mt-1">{label_header}</p>
      )}

      {/* Autocomplete Container */}
      <div className="relative" ref={dropdownRef}>
        {/* Input Field */}
        <div className="relative">
          <input
            type="text"
            name={name}
            value={inputValue || (isMultiple ? '' : getDisplayValue(value))}
            onChange={handleInputChange}
            onFocus={toggleDropdown}
            placeholder={placeholder || 'Select'}
            className={`w-full px-3 py-2 pr-10 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${invalid ? 'border-red-500' : 'border-gray-300'
              }`}
          />

          {/* Dropdown Arrow */}
          <button
            type="button"
            onClick={toggleDropdown}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
          >
            <ChevronDown size={20} className={`transition-transform ${opened ? 'rotate-180' : ''}`} />
          </button>

          {/* Loading Spinner */}
          {loading && (
            <div className="absolute right-8 top-1/2 -translate-y-1/2">
              <Loader2 size={16} className="animate-spin text-gray-500" />
            </div>
          )}
        </div>

        {/* Selected Values (Multiple) */}
        {isMultiple && Array.isArray(value) && value.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {value.map((option: any, index: number) => (
              <div
                key={index}
                className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-md border"
              >
                <span>{getDisplayValue(option)}</span>
                <button
                  type="button"
                  onClick={() => handleOptionSelect(option)}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Dropdown Options */}
        {opened && (
          <div
            className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-40 overflow-y-auto"
            onScroll={apiUrl && (!debouncedSearchTerm || debouncedSearchTerm.length === 0) ? handleScroll : undefined}
          >
            {Array.isArray(currentOptions) && currentOptions.length > 0 ? (
              currentOptions.map((option: any, index: number) => {
                const isSelected = isMultiple
                  ? Array.isArray(value) && value.some((item: any) => {
                    const optKey = item?.value ?? item?.id ?? item;
                    const selKey = option?.value ?? option?.id ?? option;
                    return String(optKey) === String(selKey);
                  })
                  : value && (() => {
                    const optKey = option?.value ?? option?.id ?? option;
                    const valKey = value?.value ?? value?.id ?? value;
                    return String(optKey) === String(valKey);
                  })();

                return (
                  <div
                    key={index}
                    onClick={() => handleOptionSelect(option)}
                    className={`px-3 py-2 cursor-pointer hover:bg-gray-100 ${isSelected ? 'bg-blue-50 text-blue-700' : 'text-gray-900'
                      }`}
                  >
                    {getDisplayValue(option)}
                  </div>
                );
              })
            ) : (
              <div className="px-3 py-2 text-gray-500 text-sm">
                {loading ? 'Loading...' : 'No options available'}
              </div>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <p className="text-red-500 text-sm mt-1">{error.message}</p>
        )}
      </div>

      {/* Add Button */}
      {addbtn && (
        <button
          type="button"
          onClick={handlebtnclick}
          className="flex items-center text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          <Plus size={16} className="mr-1" />
          {button_label}
        </button>
      )}
    </div>
  );
};

export default PaginatedAutocomplete;
