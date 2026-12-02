-- ============================================================================
-- DIAGNOSTIC - Check what's actually in the database
-- ============================================================================

-- 1. Show the actual definition of link_parent_student function
SELECT pg_get_functiondef('link_parent_student(uuid,uuid)'::regprocedure);

-- 2. Alternative: Show if the function exists and when it was last modified
SELECT 
    p.proname as function_name,
    pg_catalog.pg_get_function_arguments(p.oid) as arguments,
    CASE 
        WHEN p.prosrc LIKE '%action_type%' THEN 'STILL HAS BUG (action_type)'
        WHEN p.prosrc LIKE '%action,%' OR p.prosrc LIKE '%action\n%' THEN 'FIXED (uses action)'
        ELSE 'UNKNOWN'
    END as status
FROM pg_catalog.pg_proc p
WHERE p.proname = 'link_parent_student';
