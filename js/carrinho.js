let carrinho = JSON.parse(localStorage.getItem("pegasusCarrinho") || "[]");

// Formatar valores em reais
function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Calcular os dias da locação
function obterDiasLocacao() {
    const retirada = document.querySelector('[name="retirada"]').value;
    const devolucao = document.querySelector('[name="devolucao"]').value;

    if (!retirada || !devolucao) return 1;

    const inicio = new Date(retirada + "T00:00:00");
    const fim = new Date(devolucao + "T00:00:00");

    const diferenca = Math.ceil((fim - inicio) / 86400000);

    return Math.max(1, diferenca + 1);
}

// Calcular valor total
function calcularTotalCarrinho() {
    const dias = obterDiasLocacao();

    return carrinho.reduce((total, item) => {
        return total + item.preco * item.quantidade * dias;
    }, 0);
}

// Salvar carrinho
function salvarCarrinho() {
    localStorage.setItem("pegasusCarrinho", JSON.stringify(carrinho));
    atualizarCarrinho();
}

// Adicionar produto
function adicionarAoCarrinho(produto) {
    const existente = carrinho.find(item => item.id == produto.id);

    if (existente) {
        existente.quantidade++;
    } else {
        carrinho.push({
            id: produto.id,
            nome: produto.nome,
            preco: Number(produto.preco),
            imagem: produto.imagem,
            quantidade: 1
        });
    }

    salvarCarrinho();
    abrirCarrinho();
}

// Alterar quantidade
function alterarQuantidade(id, mudanca) {
    const item = carrinho.find(produto => produto.id == id);
    if (!item) return;

    item.quantidade += mudanca;

    if (item.quantidade <= 0) {
        removerDoCarrinho(id);
    } else {
        salvarCarrinho();
    }
}

// Remover produto
function removerDoCarrinho(id) {
    carrinho = carrinho.filter(item => item.id != id);
    salvarCarrinho();
}

// Atualizar carrinho na tela
function atualizarCarrinho() {
    const lista = document.getElementById("cartItems");
    const total = document.getElementById("cartTotal");

    const quantidade = carrinho.reduce((soma, item) => soma + item.quantidade, 0);

    document.querySelectorAll("[data-cart-count]").forEach(elemento => {
        elemento.textContent = quantidade;
    });

    if (total) total.textContent = formatarMoeda(calcularTotalCarrinho());
    if (!lista) return;

    if (carrinho.length === 0) {
        lista.innerHTML = '<p class="empty-cart">Seu carrinho está vazio.</p>';
        return;
    }

    lista.innerHTML = carrinho.map(item => `
        <article class="cart-item">
            <img src="${escaparHTML(item.imagem)}" alt="${escaparHTML(item.nome)}">
            <div class="cart-item-info">
                <strong>${escaparHTML(item.nome)}</strong>
                <span>${formatarMoeda(item.preco)} / diária</span>
                <div class="quantity-controls">
                    <button type="button" data-quantity="-1" data-id="${item.id}">−</button>
                    <span>${item.quantidade}</span>
                    <button type="button" data-quantity="1" data-id="${item.id}">+</button>
                    <button type="button" class="remove-item" data-remove="${item.id}">Remover</button>
                </div>
            </div>
            <strong class="cart-item-total">${formatarMoeda(item.preco * item.quantidade)}</strong>
        </article>
    `).join("");
}

// Proteger textos exibidos no HTML
function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[caractere]));
}

// Abrir e fechar carrinho
function abrirCarrinho() {
    const dialog = document.getElementById("cartDialog");
    if (dialog && !dialog.open) dialog.showModal();
}

function fecharCarrinho() {
    const dialog = document.getElementById("cartDialog");
    if (dialog && dialog.open) dialog.close();
}

// Registrar locação no Supabase
async function solicitarLocacao(evento) {
    evento.preventDefault();

    const formulario = evento.currentTarget;
    const mensagem = document.getElementById("checkoutMessage");
    const botao = document.getElementById("checkoutButton");

    if (carrinho.length === 0) {
        mensagem.textContent = "Adicione uma fantasia ao carrinho.";
        mensagem.className = "form-message error";
        return;
    }

    const dados = new FormData(formulario);
    const nome = dados.get("nome").trim();
    const telefone = dados.get("telefone").trim();
    const retirada = dados.get("retirada");
    const devolucao = dados.get("devolucao");

    if (devolucao < retirada) {
        mensagem.textContent = "A devolução deve ser posterior à retirada.";
        mensagem.className = "form-message error";
        return;
    }

    botao.disabled = true;
    botao.textContent = "Enviando...";

    const locacaoId = crypto.randomUUID();

    const { error } = await window.supabaseClient
        .from("locacoes")
        .insert({
            id: locacaoId,
            nome_cliente: nome,
            telefone: telefone,
            data_retirada: retirada,
            data_devolucao: devolucao,
            valor_total: calcularTotalCarrinho(),
            status: "pendente"
        });

    if (error) {
        console.log(error);
        mensagem.textContent = "Erro ao registrar a locação.";
        mensagem.className = "form-message error";
        botao.disabled = false;
        botao.textContent = "Solicitar locação →";
        return;
    }

    const itens = carrinho.map(item => ({
        locacao_id: locacaoId,
        fantasia_id: item.id,
        quantidade: item.quantidade,
        valor_unitario: item.preco
    }));

    const { error: erroItens } = await window.supabaseClient
        .from("itens_locacao")
        .insert(itens);

    if (erroItens) {
        console.log(erroItens);
        mensagem.textContent = "Locação criada, mas houve erro ao salvar os itens.";
        mensagem.className = "form-message error";
        botao.disabled = false;
        botao.textContent = "Solicitar locação →";
        return;
    }

    carrinho = [];
    salvarCarrinho();
    formulario.reset();

    mensagem.textContent = "Locação registrada com sucesso!";
    mensagem.className = "form-message success";

    botao.disabled = false;
    botao.textContent = "Solicitar locação →";
}

// Configurar os botões
document.addEventListener("DOMContentLoaded", () => {
    atualizarCarrinho();

    document.querySelectorAll("[data-cart-open]").forEach(botao => {
        botao.addEventListener("click", abrirCarrinho);
    });

    document.querySelectorAll("[data-cart-close]").forEach(botao => {
        botao.addEventListener("click", fecharCarrinho);
    });

    document.getElementById("cartItems").addEventListener("click", evento => {
        const quantidade = evento.target.closest("[data-quantity]");
        const remover = evento.target.closest("[data-remove]");

        if (quantidade) {
            alterarQuantidade(quantidade.dataset.id, Number(quantidade.dataset.quantity));
        }

        if (remover) removerDoCarrinho(remover.dataset.remove);
    });

    document.getElementById("checkoutForm").addEventListener("submit", solicitarLocacao);

    document.querySelectorAll('[name="retirada"], [name="devolucao"]').forEach(campo => {
        campo.addEventListener("change", atualizarCarrinho);
        campo.min = new Date().toISOString().split("T")[0];
    });

    const menu = document.getElementById("mainNav");
    const botaoMenu = document.getElementById("menuToggle");

    botaoMenu.addEventListener("click", () => menu.classList.toggle("open"));

    menu.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => menu.classList.remove("open"));
    });
});
