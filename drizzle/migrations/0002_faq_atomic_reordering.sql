CREATE OR REPLACE FUNCTION public.move_faq_item(_id uuid, _direction integer) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE current_item public.faq_items; adjacent public.faq_items;
BEGIN
IF NOT (select public.has_role((select auth.uid()), 'admin')) THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF _direction NOT IN (-1,1) THEN RAISE EXCEPTION 'Invalid direction'; END IF;
PERFORM pg_advisory_xact_lock(610021);
SELECT * INTO current_item FROM public.faq_items WHERE id = _id;
IF NOT FOUND THEN RAISE EXCEPTION 'FAQ not found'; END IF;
IF _direction = -1 THEN
SELECT * INTO adjacent FROM public.faq_items WHERE (sort_order,id) < (current_item.sort_order,current_item.id) ORDER BY sort_order DESC,id DESC LIMIT 1;
ELSE
SELECT * INTO adjacent FROM public.faq_items WHERE (sort_order,id) > (current_item.sort_order,current_item.id) ORDER BY sort_order,id LIMIT 1;
END IF;
IF adjacent.id IS NOT NULL THEN
UPDATE public.faq_items SET sort_order = CASE WHEN id = current_item.id THEN adjacent.sort_order ELSE current_item.sort_order END WHERE id IN (current_item.id,adjacent.id);
END IF;
END $$;
REVOKE ALL ON FUNCTION public.move_faq_item(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.move_faq_item(uuid,integer) TO authenticated;