import React, { useState, useEffect, useRef, useCallback } from "react";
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
  dataRootPath?: string;         // base object path before valuePath (e.g., 'data')
  // Server param keys and paging config
  pageParamName?: string;
  limitParamName?: string;
  queryParamName?: string;
  pageSize?: number;
  pageStartIndex?: number;         // 0 for zero-based pages, 1 for one-based
  // Fetch behavior
  fetchOnOpen?: boolean;           // fetch only when dropdown opens
  minSearchLength?: number;        // require N chars before fetching
  includePreselectedInOptions?: boolean; // inject preSelectedObject into options
  // Props from generateschema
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
  // Props from generateschema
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
  const [apiOptions, setApiOptions] = useState<unknown[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  // Import useDebounce from 'use-debounce' at the top of the file:
  // import { useDebounce } from 'use-debounce';
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const [page, setPage] = useState<number>(pageStartIndex);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const firstTimeDonePending = useRef<boolean>(true);
  const [opened, setOpened] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Form control logic - always call useController to comply with React Hooks rules
  const formControl = useController(
    control && name
      ? {
          name,
          control,
          defaultValue: ''
        }
      : { name: '', control: { _isFake: true }, defaultValue: '' }
  );

  const isMultiple = Boolean((rest as any)?.multiple);
  const value = formControl?.field.value ?? (isMultiple ? [] : null);
  const onChange = formControl?.field.onChange || (() => { });
  const invalid = formControl?.fieldState.invalid || false;
  const error = formControl?.fieldState.error;

  const dispatch = useDispatch();

  // Use static options if provided, otherwise use API options
  const currentOptions = options && options.length > 0 ? options : apiOptions;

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
        newOptions.forEach((newOption) => {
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

  // Fetch options when search term changes (only when opened and search length ok)
  useEffect(() => {
    if (!apiUrl) return;
    if (options && options.length) return; // local options mode: no server search
    if (fetchOnOpen && !opened) return;
    const validLength = (debouncedSearchTerm || '').length >= (minSearchLength || 0);
    // If user typed enough, run a fresh search without pagination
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
    if (options && options.length) return; // local options mode: no server pagination
    if ((debouncedSearchTerm || '').length > 0) return; // disable pagination while searching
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
  }, [value, settemplatevalue, dispatch]);

  return (
    <>
      <Typography {...rest}>
        {label}
        {mandatory && <span style={{ color: 'red' }}> *</span>}
      </Typography>

      {label_header && (
        <InputLabel sx={{ marginLeft: '2px', paddingTop: '6px', fontWeight: 100, color: 'grey', fontSize: '14px' }}>
          {label_header}
        </InputLabel>
      )}

      {control && name ? (
        <Controller
          name={name}
          control={control}
          render={() => (
            <Autocomplete
              {...rest}
              fullWidth
              value={value}
              freeSolo={false}
              componentsProps={{
                paper: {
                  sx: { maxHeight: 160, overflowY: 'auto' },
                  onScroll: apiUrl && (!debouncedSearchTerm || debouncedSearchTerm.length === 0) ? handleScroll : undefined,
                },
              }}
              onOpen={() => {
                setOpened(true)
                if (fetchOnOpen && apiUrl && !options.length && !initialLoaded) {
                  setPage(pageStartIndex)
                  setHasMore(true)
                  fetchOptions('', pageStartIndex)
                  setInitialLoaded(true)
                }
              }}
              onClose={() => setOpened(false)}
              options={Array.isArray(currentOptions) ? currentOptions : []}
              getOptionLabel={(option: any) => {
                if (typeof option === 'string') return option;
                return option?.label || option?.[labelKey] || String(option ?? '');
              }}
              isOptionEqualToValue={(option: any, val: any) => {
                if (option === val) return true;
                if (!option || !val) return false;
                const optKey = option?.value ?? option?.id ?? option;
                const valKey = val?.value ?? val?.id ?? val;
                return String(optKey) === String(valKey);
              }}
              filterOptions={(x) => x} // Disable default filtering for API-based search
              onInputChange={(event, newValue, reason) => {
                if (!apiUrl) return;
                if (reason === 'input') {
                  setSearchTerm(newValue || '');
                }
              }}
              onChange={(event, selectedValue) => {
                onChange(selectedValue);
                if (typeof settemplatevalue === 'function') {
                  settemplatevalue(selectedValue);
                }
                // dispatch(setSelectedTemplate(selectedValue));
                if (onSelect) {
                  onSelect(selectedValue);
                }
              }}
              ListboxProps={apiUrl && (!debouncedSearchTerm || debouncedSearchTerm.length === 0) ? { onScroll: handleScroll } : {}}
              loading={loading}
              renderInput={(params) => (
                <TextField
                  {...params}
                  name={name}
                  placeholder={placeholder || 'Select'}
                  error={invalid}
                  helperText={error?.message}
                  FormHelperTextProps={{
                    sx: { marginLeft: '0 !important' },
                  }}
                  sx={{
                    '& .MuiInputBase-root': {
                      padding: '0px 0px 0px 0px !important',
                      height: 40,
                    }
                  }}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {loading ? <CircularProgress color="inherit" size={20} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    variant='outlined'
                    key={index}
                    label={option?.label || option?.[labelKey] || option}
                    deleteIcon={<X size={12} />}
                    sx={{ color: 'text.primary' }}
                  />
                ))
              }
            />
          )}
        />
      ) : (
        <Autocomplete
          {...rest}
          fullWidth
          value={value}
          freeSolo={false}
          componentsProps={{
            paper: {
              sx: { maxHeight: 160, overflowY: 'auto' },
              onScroll: apiUrl && (!debouncedSearchTerm || debouncedSearchTerm.length === 0) ? handleScroll : undefined,
            },
          }}
          onOpen={() => {
            setOpened(true)
            if (fetchOnOpen && apiUrl && !options.length && !initialLoaded) {
              setPage(pageStartIndex)
              setHasMore(true)
              fetchOptions('', pageStartIndex)
              setInitialLoaded(true)
            }
          }}
          onClose={() => setOpened(false)}
          options={Array.isArray(currentOptions) ? currentOptions : []}
          getOptionLabel={(option: any) => {
            if (typeof option === 'string') return option;
            return option?.label || option?.[labelKey] || String(option ?? '');
          }}
          isOptionEqualToValue={(option: any, val: any) => {
            if (option === val) return true;
            if (!option || !val) return false;
            const optKey = option?.value ?? option?.id ?? option;
            const valKey = val?.value ?? val?.id ?? val;
            return String(optKey) === String(valKey);
          }}
          filterOptions={(x) => x}
          onInputChange={(event, newValue, reason) => {
            if (!apiUrl) return;
            if (reason === 'input') {
              setSearchTerm(newValue || '');
            }
          }}
          onChange={(event, selectedValue) => {
            onChange(selectedValue);
            if (typeof settemplatevalue === 'function') {
              settemplatevalue(selectedValue);
            }
            // dispatch(setSelectedTemplate(selectedValue));
            if (onSelect) {
              onSelect(selectedValue);
            }
          }}
          ListboxProps={apiUrl && (!debouncedSearchTerm || debouncedSearchTerm.length === 0) ? { onScroll: handleScroll } : {}}
          loading={loading}
          renderInput={(params) => (
            <TextField
              {...params}
              name={name}
              placeholder={placeholder || 'Select'}
              error={invalid}
              helperText={error?.message}
              FormHelperTextProps={{
                sx: { marginLeft: '0 !important' },
              }}
              sx={{
                '& .MuiInputBase-root': {
                  padding: '0px 0px 0px 0px !important',
                  height: 40,
                }
              }}
              InputProps={{
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loading ? <CircularProgress color="inherit" size={20} /> : null}
                    {params.InputProps.endAdornment}
                  </>
                ),
              }}
            />
          )}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => (
              <Chip
                {...getTagProps({ index })}
                variant='outlined'
                key={index}
                label={option?.label || option?.[labelKey] || option}
                deleteIcon={<X size={12} />}
                sx={{ color: 'text.primary' }}
              />
            ))
          }
        />
      )}
      {addbtn && (
        <Button onClick={handlebtnclick} sx={{ textTransform: 'none !important', pl: 0 }}>
          <Plus size={16} style={{ marginRight: '3px' }} />
          {button_label}
        </Button>
      )}
    </>
  );
};

export default PaginatedAutocomplete;
