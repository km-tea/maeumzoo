// 등록한 지 1년이 지난 학생의 기록을 지웁니다(카드·그림·댓글·응원도 함께 삭제).
export async function purge(q) {
  await q("delete from students where created_at < now() - interval '1 year'");
  await q("delete from classes c where c.created_at < now() - interval '1 year' and not exists (select 1 from students s where s.class_id = c.id)");
}
