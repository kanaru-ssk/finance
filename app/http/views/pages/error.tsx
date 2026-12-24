import { Layout } from "../layout.tsx";

type Props = { title: string };

export function ErrorPage({ title }: Props) {
  return (
    <Layout title={title} path="">
      <h1>{title}</h1>
    </Layout>
  );
}
