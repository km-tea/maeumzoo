-- 이미 배포해서 '새싹초'와 '새싹초등학교'가 따로 등록된 경우, Neon SQL Editor에서 한 번 실행하세요.
-- 실행 전에 Neon에서 백업용 브랜치를 만들어 두는 것을 권합니다.
-- 학생과 기록은 지우지 않습니다.
do $$
declare
  old record;
  new_name text;
  target integer;
begin
  for old in select * from classes order by id loop
    new_name := regexp_replace(replace(old.school, ' ', ''), '(초등학교|초등|초교)$', '초');
    new_name := regexp_replace(new_name, '중학교$', '중');
    new_name := regexp_replace(new_name, '(고등학교|고교)$', '고');
    if new_name = old.school then continue; end if;

    select id into target from classes where school = new_name and grade = old.grade and class_no = old.class_no;
    if target is null then
      update classes set school = new_name where id = old.id;
    else
      -- 이름이 겹치지 않는 학생만 옮긴다(글·그림·댓글은 학생을 따라간다)
      update students s set class_id = target
        where s.class_id = old.id
          and not exists (select 1 from students t where t.class_id = target and t.name = s.name);
      delete from classes c where c.id = old.id and not exists (select 1 from students s where s.class_id = c.id);
    end if;
  end loop;
end $$;

-- 양쪽에 같은 이름이 있어 옮기지 못한 학생(결과가 없으면 모두 합쳐진 것입니다)
select c.school, c.grade, c.class_no, s.name
from students s join classes c on c.id = s.class_id
where c.school ~ '(초등학교|초등|초교|중학교|고등학교|고교)$' or position(' ' in c.school) > 0;
