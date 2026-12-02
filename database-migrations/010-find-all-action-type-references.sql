-- ============================================================================
-- Find ALL references to action_type in the entire database
-- ============================================================================

-- 1. Check all function definitions for action_type
SELECT 
    p.proname as function_name,
    pg_catalog.pg_get_function_arguments(p.oid) as arguments,
    CASE 
        WHEN p.prosrc LIKE '%action_type%' THEN '❌ CONTAINS action_type (BUG)'
        ELSE '✅ No action_type found'
    END as status,
    left(p.prosrc, 500) as source_preview
FROM pg_catalog.pg_proc p
LEFT JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
AND p.prosrc LIKE '%linking_audit%'
ORDER BY p.proname;

-- 2. Check for any triggers on linking_audit table
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'linking_audit';

-- 3. List all functions that mention linking_audit
SELECT DISTINCT
    p.proname as function_name
FROM pg_catalog.pg_proc p
WHERE p.prosrc LIKE '%linking_audit%'
ORDER BY p.proname;
