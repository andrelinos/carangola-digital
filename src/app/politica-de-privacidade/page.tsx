import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Política de Privacidade',
  description:
    'Saiba como o Carangola Digital coleta, utiliza e protege seus dados pessoais.',
  alternates: {
    canonical: '/politica-de-privacidade',
  },
}

export default function PrivacyPolicyPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="mb-6 font-semibold text-4xl">Política de Privacidade</h1>

      <p className="mb-4">
        Bem-vindo ao Carangola Digital. A sua privacidade é importante para nós.
        Por isso, esta Política de Privacidade visa deixá-la ciente de como
        coletamos, usamos e compartilhamos suas informações.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        1️⃣ Coleta de Informações
      </h2>

      <p className="mb-4">
        Coletamos informações pessoais que você nos fornece ao se cadastrar,
        usar nossos serviços ou entrar em contato. Isso pode incluir nome,
        e-mail, telefone, redes sociais, endereço e outras informações de
        interesse para o funcionamento do serviço.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        2️⃣ Uso das Informações
      </h2>

      <p className="mb-4">
        As informações que você nos proporciona serão usadas para:
      </p>

      <ul className="mb-4 ml-0 list-none space-y-2">
        <li>🔹 Criar e gerenciar seu perfil no Carangola Digital</li>
        <li>🔹 Melhorar nossos serviços e atender às suas necessidades</li>
        <li>
          🔹 Disponibilizar uma plataforma para encontrar comércios da cidade
        </li>
        <li>🔹 Comunicar sobre atualizações, recursos e outras novidades</li>
      </ul>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        3️⃣ Compartilhamento de Informações
      </h2>

      <p className="mb-4">
        Apenas compartilhamos suas informações pessoais com terceiros quando:
      </p>

      <ul className="mb-4 ml-0 list-none space-y-2">
        <li>🔹 É preciso para atender a uma solicitação sua</li>
        <li>🔹 É exigido por lei ou autoridade competente</li>
        <li>
          🔹 É preciso para o funcionamento do serviço, como no caso de parceria
          com prestadores
        </li>
      </ul>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        4️⃣ Cookies e Tecnologias Semelhantes
      </h2>

      <p className="mb-4">
        Utilizamos cookies para registrar suas preferências, facilitar o uso do
        site e analisar o tráfego. Você consegue gerenciar suas preferências de
        cookies nas configurações do seu navegador.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">5️⃣ Seus Direitos</h2>

      <p className="mb-4">
        Você tem direito de acessar, retificar, excluir e transferir suas
        informações pessoais. Se desejar, também pode entrar em contato para
        esclarecimentos sobre o uso de seus dados.
      </p>

      <h2 className="mt-6 mb-4 font-semibold text-2xl">
        6️⃣ Alterações nesta Política
      </h2>

      <p className="mb-4">
        Reservamo-nos o direito de atualizar esta Política de Privacidade
        periodicamente. Sempre que houver uma alteração, a nova versão será
        publicada nesta mesma página.
      </p>

      <p className="mb-4">
        Se desejar, entre em contato pelas alternativas de contato em{' '}
        <a href="/fale-conosco">Fale conosco</a>.
      </p>
    </section>
  )
}
