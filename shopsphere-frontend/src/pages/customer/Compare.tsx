import React from "react";
import { Link } from "react-router-dom";
import { BarChart3, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShop } from "@/features/customer/shop/shop.hooks";

const Compare = () => {
  const { compareList, products, removeFromCompare, clearAllCompare } =
    useShop();
  const compareProducts = products.filter((p) =>
    compareList.includes(p.productId),
  );

  return (
    <div className="container py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Compare Products {compareList.length > 0 && `(${compareList.length})`}
        </h1>
        {
          compareList.length > 0 &&
          (
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={clearAllCompare}
          >
            Clear All
          </Button>
          )
        }
      </div>

      {compareList.length === 0 ? (
        <div className="container py-16 text-center">
        <BarChart3 className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">No products to compare</h1>
        <p className="text-muted-foreground mb-4">
          Add products to compare their features side by side.
        </p>
        <Button asChild>
          <Link to="/products">Browse Products</Link>
        </Button>
      </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border rounded-lg shadow-sm">
            <thead>
              <tr className="bg-muted">
                <th className="p-4 text-left font-semibold">Products</th>
                {compareProducts.map((product) => (
                  <th key={product.productId} className="p-4 text-left relative">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-2 right-2 text-destructive"
                      onClick={() => removeFromCompare(product.productId)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <div className="flex flex-col items-start">
                      <div className="h-20 w-20 rounded-md bg-muted overflow-hidden">
                        {product.attachments?.[0] ? (
                          <img
                            src={product.attachments[0].url}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl">📦</span>
                        )}
                      </div>
                      <p className="font-medium text-sm mt-2">{product.name}</p>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr>
                <td className="p-4 font-semibold text-gray-700 bg-gray-50/50">
                  Price
                </td>
                {compareProducts.map((product) => (
                  <td
                    key={product.productId}
                    className="p-4 text-lg font-bold text-primary"
                  >
                    ₹{Number(product.price).toFixed(2)}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-gray-700 bg-gray-50/50">
                  Category
                </td>
                {compareProducts.map((product) => (
                  <td key={product.productId} className="p-4 text-gray-600">
                    {/* {product.category.name} */}
                    {product.categoryName || "N/A"}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-semibold text-gray-700 bg-gray-50/50">
                  Description
                </td>
                {compareProducts.map((product) => (
                  <td
                    key={product.productId}
                    className="p-4 text-sm text-gray-600 leading-relaxed min-w-[200px]"
                  >
                    {product.description || "No description available."}
                  </td>
                ))}
              </tr>

              {/* Dynamic Attributes Row - Simplified for now, can be expanded if attributes are standardized */}
              {compareProducts.some(
                (p) => p.attributes && p.attributes.length > 0,
              ) && (
                <>
                  <tr className="bg-gray-100">
                    <td
                      colSpan={compareProducts.length + 1}
                      className="p-2 text-center font-bold text-gray-500 text-xs uppercase tracking-wide"
                    >
                      Specifications
                    </td>
                  </tr>
                  
                  <tr>
                    <td className="p-4 font-semibold text-gray-700 bg-gray-50/50 align-top">
                      Attributes
                    </td>
                    {compareProducts.map((product) => (
                      <td key={product.productId} className="p-4 align-top">
                        {product.attributes && product.attributes.length > 0 ? (
                          <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-sm">
                            {product.attributes.map((attr) => (
                              <React.Fragment key={attr.attributeId}>
                                <dt className="font-medium text-gray-600">
                                  {attr.name}:
                                </dt>
                                <dd className="text-gray-900">{attr.value}</dd>
                              </React.Fragment>
                            ))}
                          </dl>
                        ) : (
                          <span className="text-gray-400 italic">
                            No specifications
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      )}


      
    </div>
  );
};

export default Compare;
