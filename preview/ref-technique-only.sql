-- مرجع تقنية: الفيديو المتقطع (مشاهد مقربة) بيتعلّم عليه بالإيد، والعدّ بيتشال من العرض.
alter table if exists form_references add column if not exists technique_only boolean not null default false;

-- الأربعة اللي اتأكدت من لقطاتها إنها مونتاج: مشهد واسع + إدراج لقطات مقربة.
update form_references set technique_only = true, updated_at = now()
 where exercise in ('LEG EXTENSION MACHINE','PUSH-UP (PROGRESSION)','SEATED CABLE ROW','SEATED LEG CURL');
