<script lang="ts">
  import type { Snippet } from 'svelte';
  import { AMIBack } from '$lib/ami-navigation';

  interface Props {
    backUrl: string;
    allowHistoryBack?: boolean;
    logo?: string;
    logoAlt?: string;
    title?: string;
    children?: Snippet;
    className?: string;
    onBack?: (() => void) | null;
  }
  let {
    backUrl,
    allowHistoryBack,
    logo,
    logoAlt,
    children,
    title,
    className,
    onBack,
  }: Props = $props();
  let scrolled = $state(false);

  window.onscroll = () => {
    scrolled = document.body.scrollTop > 20 || document.documentElement.scrollTop > 20;
  };

  const back = () => {
    if (onBack) {
      onBack();
    }
    AMIBack(backUrl, allowHistoryBack);
  };
</script>

<nav class={[{scrolled}, className]}>
  <div class="backbutton-wrapper">
    <button
      onclick={back}
      data-testid="back-button"
      class="fr-btn fr-icon-arrow-left-line fr-btn--tertiary-no-outline"
    >
      Retour à la page précédente
    </button>
  </div>
  {#if logo}
    <div class="logo">
      <img src={logo} alt={logoAlt ? logoAlt : ""}>
    </div>
  {/if}
  {#if title}
    <div class={{title, withLogo: logo != undefined}}>
      <h1 class="fr-h3 fr-mb-0">{title}</h1>
      {#if children}
        {@render children()}
      {/if}
    </div>
  {:else}
    {#if children}
      {@render children()}
    {/if}
  {/if}
</nav>

<style>
  nav {
    &:not(.not-sticky) {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      min-height: 4rem;
      padding: 1rem;
    }
    background-color: var(--background-default-grey);
    transition: 0.4s;
    z-index: 1000;

    &.not-sticky {
      padding-top: 1rem;
    }
    .backbutton-wrapper {
      position: absolute;
      left: 0.5rem;
      z-index: 50;
    }
    .logo {
      display: flex;
      justify-content: center;
      margin-bottom: 0.5rem;
      max-height: 80px;
      transition: 0.4s;
    }
    .title {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      transition: 0.4s;
      transform: translateY(2.5rem);
      h1 {
        transition: 0.4s;
        text-overflow: ellipsis;
        overflow: hidden;
        white-space: nowrap;
      }
      &.withLogo {
        padding-top: 0;
        text-align: center;
      }
    }
    &.small-header,
    &.scrolled {
      padding-bottom: 0.5rem;
      .logo {
        max-height: 40px;
        margin-bottom: 0;
      }
      .title {
        transform: translateY(0);
        h1 {
          transform: translateX(2rem);
          transition: 0.4s;
          padding-right: 2rem;
        }
        &.withLogo {
          padding-left: 0;
        }
      }
    }
  }
</style>
