// Carregar fantasias do Supabase
async function carregarCatalogo() {
    const pagina = document.body.dataset.page;

    const { data, error } = await window.supabaseClient
        .from("fantasias")
        .select("*")
        .eq("pagina", pagina)
        .eq("disponivel", true)
        .order("destaque", { ascending: false });

    if (error) {
        console.log(error);
        alert("Erro ao carregar as fantasias.");
        return;
    }

    if (pagina === "inicio") {
        const fantasias = data.filter(item => item.categoria !== "Mascote");
        const mascotes = data.filter(item => item.categoria === "Mascote");

        renderizarProdutos("fantasiasGrid", fantasias);
        renderizarProdutos("mascotesGrid", mascotes);
    } else {
        renderizarProdutos("halloweenGrid", data);
    }

    document.querySelectorAll("[data-add-product]").forEach(botao => {
        botao.addEventListener("click", () => {
            const produto = data.find(item => item.id == botao.dataset.addProduct);
            if (produto) adicionarAoCarrinho(produto);
        });
    });

    configurarBusca("searchHome");
    configurarBusca("searchHalloween");
}

// Criar cartões dos produtos
function criarCard(produto) {
    return `
        <article class="product-card">
            <div class="product-image-wrap">
                <img src="${escaparHTML(produto.imagem)}" alt="${escaparHTML(produto.nome)}" loading="lazy">
                ${produto.destaque ? '<span class="product-badge">DESTAQUE</span>' : ''}
            </div>
            <div class="product-info">
                <div class="product-meta">
                    <span>${escaparHTML(produto.categoria)}</span>
                    <span>LOCAÇÃO</span>
                </div>
                <h3>${escaparHTML(produto.nome)}</h3>
                <p>${escaparHTML(produto.descricao)}</p>
                <div class="product-bottom">
                    <strong>${formatarMoeda(produto.preco)} <small>/ diária</small></strong>
                    <button class="add-button" type="button" data-add-product="${produto.id}">Adicionar +</button>
                </div>
            </div>
        </article>
    `;
}

// Mostrar produtos na página
function renderizarProdutos(id, produtos) {
    const grade = document.getElementById(id);
    if (!grade) return;

    if (produtos.length === 0) {
        grade.innerHTML = "<p>Nenhum produto encontrado.</p>";
        return;
    }

    grade.innerHTML = produtos.map(criarCard).join("");
}

// Pesquisar fantasias
function configurarBusca(id) {
    const campo = document.getElementById(id);
    if (!campo) return;

    campo.addEventListener("input", () => {
        const pesquisa = campo.value.toLowerCase();

        document.querySelectorAll(".product-card").forEach(card => {
            const nome = card.textContent.toLowerCase();
            card.style.display = nome.includes(pesquisa) ? "" : "none";
        });
    });
}

document.addEventListener("DOMContentLoaded", carregarCatalogo);
