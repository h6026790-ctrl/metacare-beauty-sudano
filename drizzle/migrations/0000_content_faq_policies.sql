CREATE TABLE public.faq_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_ar text NOT NULL DEFAULT '' CHECK (char_length(question_ar) <= 300),
  question_en text NOT NULL DEFAULT '' CHECK (char_length(question_en) <= 300),
  answer_ar text NOT NULL DEFAULT '' CHECK (char_length(answer_ar) <= 3000),
  answer_en text NOT NULL DEFAULT '' CHECK (char_length(answer_en) <= 3000),
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX faq_items_sort_idx ON public.faq_items (sort_order);

CREATE TABLE public.policy_pages (
  slug text PRIMARY KEY CHECK (slug IN ('privacy','terms','returns')),
  body_ar text NOT NULL DEFAULT '' CHECK (char_length(body_ar) <= 20000),
  body_en text NOT NULL DEFAULT '' CHECK (char_length(body_en) <= 20000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
CREATE INDEX policy_pages_updated_by_idx ON public.policy_pages (updated_by);

GRANT SELECT ON public.faq_items, public.policy_pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.faq_items, public.policy_pages TO authenticated;
GRANT ALL ON public.faq_items, public.policy_pages TO service_role;

ALTER TABLE public.faq_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "faq anon read published" ON public.faq_items FOR SELECT TO anon USING (is_published);
CREATE POLICY "faq auth read" ON public.faq_items FOR SELECT TO authenticated
  USING (is_published OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "faq admin insert" ON public.faq_items FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "faq admin update" ON public.faq_items FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "faq admin delete" ON public.faq_items FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "policies anon read" ON public.policy_pages FOR SELECT TO anon USING (true);
CREATE POLICY "policies auth read" ON public.policy_pages FOR SELECT TO authenticated USING (true);
CREATE POLICY "policies admin insert" ON public.policy_pages FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "policies admin update" ON public.policy_pages FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "policies admin delete" ON public.policy_pages FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TRIGGER faq_items_touch BEFORE UPDATE ON public.faq_items
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER policy_pages_touch BEFORE UPDATE ON public.policy_pages
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.faq_items (question_ar, question_en, answer_ar, answer_en, sort_order) VALUES
('لماذا الأسعار غير ظاهرة؟','Why are prices hidden?','نعرض الأسعار للعميلات المسجّلات فقط لضمان تجربة شخصية ومحدّثة. إنشاء الحساب مجاني ويستغرق دقيقة.','We show prices to registered customers only, for a personal and up-to-date experience. Creating an account is free and takes a minute.',1),
('متى يصل طلبي؟','When will my order arrive?','داخل ود مدني نوصّل في نفس اليوم أو خلال ٢٤ ساعة كحدٍ أقصى بعد تأكيد الدفع.','Inside Wad Madani, same day or within 24 hours of payment confirmation.',2),
('ما طرق الدفع المتاحة؟','What payment methods are available?','حالياً الدفع بالتحويل البنكي عبر بنك الخرطوم، ويتم التأكيد يدوياً من خدمة العملاء.','Bank transfer via Bank of Khartoum. Every payment is confirmed manually by our team.',3),
('هل المنتجات أصلية؟','Are products authentic?','نعم، كل المنتجات موثّقة من الموزعين المعتمدين ولن نبيع أي منتج مقلّد.','Yes. Every product is sourced from authorized distributors. We never sell counterfeits.',4),
('هل يمكنني إرجاع المنتج؟','Can I return a product?','يمكنكِ الإرجاع خلال ٧٢ ساعة إذا وصل المنتج تالفاً أو غير مطابق. راجعي سياسة الإرجاع.','Returns within 72 hours if the product is damaged or does not match. See our return policy.',5),
('كيف يتم تفعيل حسابي؟','How is my account activated?','بعد التسجيل، يقوم فريق خدمة العملاء بمراجعة الحساب وتفعيله خلال وقت قصير.','After you register, Customer Service reviews and activates your account shortly.',6);

INSERT INTO public.policy_pages (slug, body_ar, body_en) VALUES
('privacy','نحرص على حماية بياناتكِ الشخصية وعدم مشاركتها مع أي طرف ثالث.','We protect your personal data and never share it with third parties.'),
('terms','باستخدامكِ لمتجر ميتاكير بيوتي فأنتِ توافقين على هذه الشروط.','By using Metacare Beauty you agree to these terms.'),
('returns','يمكن إرجاع المنتجات خلال ٧٢ ساعة في حال التلف أو عدم المطابقة.','Products can be returned within 72 hours if damaged or mismatched.');