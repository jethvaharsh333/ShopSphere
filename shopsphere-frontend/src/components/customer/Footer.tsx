import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Globe, Package } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t bg-muted/30">
      <div className="container py-12">
        <div className="grid grid-cols-1 gap-8 sm:justify-items-center sm:grid-cols-3">
          {/* Brand */}
          <div>
            <Link to="/" className="flex items-center gap-2 font-bold text-lg">
              <Globe className="h-5 w-5 text-primary" />
              ShopSphere
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              {t("footer.brand_text")}
            </p>
          </div>

          {/* Shop */}
          <div>
            <h3 className="font-semibold text-sm mb-3">{t("footer.shop")}</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  to="/products"
                  className="hover:text-foreground transition-colors"
                >
                  {t("listing.all_products")}
                </Link>
              </li>
              
              <li>
                <Link
                  to="/compare"
                  className="hover:text-foreground transition-colors"
                >
                  Compare
                </Link>
              </li>
              <li>
                <Link
                  to="/customer-support"
                  className="hover:text-foreground transition-colors"
                >
                  Customer Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="font-semibold text-sm mb-3">
              {t("footer.account")}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  to="/profile"
                  className="hover:text-foreground transition-colors"
                >
                  {t("nav.profile")}
                </Link>
              </li>
              <li>
                <Link
                  to="/orders"
                  className="hover:text-foreground transition-colors"
                >
                  {t("nav.orders")}
                </Link>
              </li>
              <li>
                <Link
                  to="/wishlist"
                  className="hover:text-foreground transition-colors"
                >
                  {t("nav.wishlist")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          {/* <div>
            <h3 className="font-semibold text-sm mb-3">{t('nav.support')}</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/complaints" className="hover:text-foreground transition-colors">{t('nav.support')}</Link></li>
              <li><Link to="/notifications" className="hover:text-foreground transition-colors">{t('nav.notifications')}</Link></li>
            </ul>
          </div> */}
        </div>

        <Separator className="my-8" />

        <p className="text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} ShopSphere.{" "}
          {t("footer.rights_reserved")}
        </p>
      </div>
    </footer>
  );
}
