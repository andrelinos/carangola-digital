import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Termos de Uso',
  description:
    'Leia os Termos de Uso da plataforma Carangola Digital para usuários, anunciantes e estabelecimentos cadastrados.',
  alternates: {
    canonical: '/termos-de-uso',
  },
}

export default function TermsOfServicePage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="mb-6 font-semibold text-4xl">Termos de Uso</h1>

      <p className="mb-4">
        Bem-vindo ao <strong>Carangola Digital</strong>. Estes Termos de Uso
        regem o acesso e a utilização da plataforma, tanto pelo usuário quanto
        pelos estabelecimentos nela cadastrados. Apenas use o Carangola Digital
        se você concordar com todos estes termos.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">1️⃣ Aceitação</h2>

      <p className="mb-4">
        Ao usar o Carangola Digital, você confirma que leu, entendeu e aceitou
        estes Termos de Uso e nossa{' '}
        <a
          href="/politica-de-privacidade"
          className="text-blue-500 hover:underline"
        >
          Política de Privacidade
        </a>
        .
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">2️⃣ Uso da Plataforma</h2>

      <p className="mb-4">
        A plataforma é destinada ao uso de pessoas e empresas que desejam
        divulgar suas atividades comerciais, compartilhar suas redes, telefone,
        e outras informações de interesse da comunidade.
      </p>

      <ul className="mb-4 ml-0 list-none space-y-2">
        <li>🔹 Apenas use o Carangola Digital para propósitos lícitos.</li>
        <li>
          🔹 Não envie mensagens de spam, conteúdos abusivos, discriminatórios
          ou ilegais.
        </li>
        <li>🔹 É preciso ter pelo menos 18 anos para usar o serviço.</li>
      </ul>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        3️⃣ Cadastros e Conteúdo
      </h2>

      <p className="mb-4">
        Os estabelecimentos são responsáveis pelo conteúdo que compartilham na
        plataforma. Apenas incluiremos nas listas comerciais conteúdos que
        respeitem a moral, a legalidade e o interesse da comunidade.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        4️⃣ Propriedade Intelectual
      </h2>

      <p className="mb-4">
        A plataforma, seu nome, suas marcas e seu código-fonte são propriedade
        do Carangola Digital. É vedada a cópia, modificação, distribuição ou uso
        comercial de qualquer parte da plataforma, a menos que expressamente
        autorizado.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        5️⃣ Limitação de Responsabilidade
      </h2>

      <p className="mb-4">
        O Carangola Digital não se responsabiliza pelo conteúdo compartilhado
        pelos estabelecimentos, sendo ele de inteira responsabilidade de seus
        respectivos proprietários. A plataforma também não responde pelo uso de
        informações compartilhadas publicamente pelos usuários.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        6️⃣ Alterações nos Termos
      </h2>

      <p className="mb-4">
        Reservamo-nos o direito de atualizar estes Termos de Uso a qualquer
        momento. A nova versão entrará em vigor assim que publicada nesta mesma
        página. É sua responsabilidade verificar periodicamente se houve
        alteração.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">7️⃣ Contato</h2>

      <p className="mb-4">
        Se você tiver dúvidas sobre estes Termos de Uso, entre em contato pelas
        alternativas de contato em <a href="/fale-conosco">Fale conosco</a>.
      </p>
    </section>
  )
}
